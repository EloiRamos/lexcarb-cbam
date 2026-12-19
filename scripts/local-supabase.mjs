import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const project = process.env.LEXCARB_LOCAL_PROJECT ?? 'lexcarb-local';
if (!/^lexcarb-[a-z0-9-]{1,30}$/.test(project)) throw new Error('Invalid local project name.');
const commands = {
  start: ['start'],
  stop: ['stop', '--project-id', project],
  reset: ['db', 'reset', '--local'],
  status: ['status', '--output', 'json'],
  migrations: ['migration', 'list', '--local'],
  lint: ['db', 'lint', '--local', '--fail-on', 'error'],
  advisors: ['db', 'advisors', '--local', '--type', 'security', '--level', 'info', '--fail-on', 'error'],
};

const command = process.argv[2];
if (!Object.hasOwn(commands, command) || process.argv.length !== 3) {
  throw new Error('Use start, stop, reset, status, migrations, lint or advisors.');
}
if (!/^project_id = "lexcarb-local"$/m.test(readFileSync('supabase/config.toml', 'utf8')) ||
    ['project-ref', 'linked-project.json'].some(file => existsSync(join('supabase/.temp', file)))) {
  throw new Error('Expected the unlinked LexCarb local project.');
}

const context = execFileSync('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], {
  encoding: 'utf8',
}).trim();
const endpoint = process.env.DOCKER_HOST ?? context;
const upstream = endpoint.slice('unix://'.length);
if (!endpoint.startsWith('unix:///') || !statSync(upstream).isSocket()) {
  throw new Error('Docker must use a local Unix socket.');
}

const socketDir = mkdtempSync(join(tmpdir(), 'lexcarb-local-'));
const socket = join(socketDir, 'docker.sock');
const server = createServer((incoming, outgoing) => {
  function forward(body) {
    const headers = { ...incoming.headers };
    if (body !== undefined) {
      delete headers['transfer-encoding'];
      headers['content-length'] = Buffer.byteLength(body);
    }
    const proxy = request({ socketPath: upstream, path: incoming.url, method: incoming.method, headers }, response => {
      outgoing.writeHead(response.statusCode, response.headers);
      response.pipe(outgoing);
    });
    proxy.on('error', () => outgoing.writeHead(502).end());
    if (body === undefined) incoming.pipe(proxy);
    else proxy.end(body);
  }

  if (incoming.method !== 'POST' || !incoming.url?.split('?')[0].endsWith('/containers/create')) {
    forward();
    return;
  }
  const chunks = [];
  incoming.on('data', chunk => chunks.push(chunk));
  incoming.on('end', () => {
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (body.Labels?.['com.supabase.cli.project'] !== project) {
        outgoing.writeHead(403).end();
        return;
      }
      for (const binding of Object.values(body.HostConfig?.PortBindings ?? {}).flat()) {
        binding.HostIp = '127.0.0.1';
      }
      forward(JSON.stringify(body));
    } catch {
      outgoing.writeHead(400).end();
    }
  });
});

await new Promise((resolve, reject) => server.once('error', reject).listen(socket, resolve));
const child = spawn(process.env.LEXCARB_SUPABASE_CLI ?? 'supabase', commands[command], {
  env: { ...process.env, SUPABASE_PROJECT_ID: project, DOCKER_CONTEXT: '', DOCKER_HOST: 'unix://' + socket },
  stdio: command === 'start' ? ['inherit', 'ignore', 'inherit'] : 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
try {
  process.exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => resolve(code ?? 1));
  });
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  rmSync(socketDir, { recursive: true, force: true });
}
