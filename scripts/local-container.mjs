import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, statfsSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';

const project = process.env.LEXCARB_LOCAL_PROJECT ?? 'lexcarb-local';
const [command, ...args] = process.argv.slice(2);
if (!/^lexcarb-[a-z0-9-]{1,30}$/.test(project)) throw new Error('Invalid local project name.');
if (!['up', 'down', 'status', 'reset'].includes(command) ||
    (command !== 'reset' && args.length !== 0)) {
  throw new Error('Use up, down, status or reset --confirm <project>.');
}
if (command === 'reset' && (args.length !== 2 || args[0] !== '--confirm' || args[1] !== project)) {
  throw new Error('Reset requires --confirm followed by the exact project name.');
}

const marker = '.local-tools/local-container-project';
const privateFiles = ['.env.local', '.local-users.private.json'];
if (existsSync(marker) && readFileSync(marker, 'utf8') !== project) {
  throw new Error('This checkout already belongs to a different local project.');
}
if (project !== 'lexcarb-local' && !existsSync(marker) && privateFiles.some(file => existsSync(file))) {
  throw new Error('Use a clean checkout for a separately named project.');
}
if (existsSync('supabase/.temp/project-ref') || existsSync('supabase/.temp/linked-project.json')) {
  throw new Error('Use an unlinked local checkout.');
}

const env = { ...process.env, LEXCARB_LOCAL_PROJECT: project };
const capture = (program, argv) => execFileSync(program, argv, {
  encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
const endpoint = process.env.DOCKER_HOST ?? capture('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}']);
if (!endpoint.startsWith('unix:///') || !statSync(endpoint.slice(7)).isSocket()) {
  throw new Error('Docker must use a local Unix socket.');
}
// Bind Compose and the Supabase wrapper to the same locally verified endpoint.
delete env.DOCKER_CONTEXT;
env.DOCKER_HOST = endpoint;

function run(program, argv) {
  execFileSync(program, argv, { stdio: 'inherit', env });
}

function compose(...argv) {
  // Compose otherwise gives inherited values precedence over the generated configuration.
  const values = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {};
  for (const key of ['VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'AUTHORIZED_SUBJECT_ID']) {
    delete env[key];
    if (values[key]) env[key] = values[key];
  }
  run('docker', ['compose', '--env-file', '/dev/null', '--project-name', project, ...argv]);
}

function supabase(verb) {
  run(process.execPath, ['scripts/local-supabase.mjs', verb]);
}

function macHeadroom(requiredGiB) {
  if (process.platform !== 'darwin' || project !== 'lexcarb-task05b2') return;
  const { bavail, bsize } = statfsSync('.');
  const free = bavail * bsize / 2 ** 30;
  console.log(`Free disk space: ${free.toFixed(2)} GiB`);
  if (free < requiredGiB) throw new Error(`The next Docker step needs ${requiredGiB} GiB free.`);
}

async function ensureDemo() {
  const values = parseEnv(readFileSync('.env.local', 'utf8'));
  if (values.VITE_SUPABASE_URL !== 'http://127.0.0.1:55421') {
    throw new Error('Expected the disposable loopback Auth address.');
  }
  const credentials = JSON.parse(readFileSync('.local-users.private.json', 'utf8')).bound;
  if (credentials?.email !== 'bound@example.test') throw new Error('Expected a synthetic local account.');
  const auth = createClient(values.VITE_SUPABASE_URL, values.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const result = await auth.auth.signInWithPassword(credentials);
  if (!result.data.session || result.data.user?.id !== values.AUTHORIZED_SUBJECT_ID) {
    throw new Error('The local bound account failed the readiness sign-in.');
  }
  const headers = { Authorization: 'Bearer ' + result.data.session.access_token };
  const base = 'http://127.0.0.1:5173/api';
  try {
    const state = await fetch(base + '/demo-workspace-state', { headers, signal: AbortSignal.timeout(10_000) });
    if (!state.ok) throw new Error('The local API failed the authenticated readiness read.');
    if ((await state.json()).runtime_status === 'EMPTY') {
      const loaded = await fetch(base + '/demo-load-atomic', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(30_000),
      });
      if (!loaded.ok) {
        const current = await fetch(base + '/demo-workspace-state', { headers, signal: AbortSignal.timeout(10_000) });
        if (!current.ok || (await current.json()).runtime_status !== 'DEMO_LOADED') {
          throw new Error('The local API could not load the synthetic dataset.');
        }
      }
    }
  } finally {
    const { error } = await auth.auth.signOut({ scope: 'local' });
    if (error) console.error('The temporary readiness session could not be revoked.');
  }
}

if (command === 'up') {
  mkdirSync('.local-tools', { recursive: true });
  if (!existsSync(marker)) writeFileSync(marker, project, { flag: 'wx', mode: 0o600 });
  const cli = '.local-tools/supabase';
  if (!existsSync(cli)) run('sh', ['scripts/install-local-supabase.sh']);
  env.LEXCARB_SUPABASE_CLI = cli;
  // The Mac acceptance runner checks each pinned Supabase image before allowing start.
  macHeadroom(8);
  supabase('start');
  macHeadroom(8);
  if (!privateFiles.every(file => existsSync(file))) {
    run(process.execPath, ['--import', 'tsx', 'scripts/prepare-local-demo.ts']);
  }
  macHeadroom(8);
  const builder = process.env.BUILDX_BUILDER;
  compose('build', ...(builder ? ['--builder', builder] : []));
  macHeadroom(8);
  compose('up', '--detach', '--no-build', '--wait', '--wait-timeout', '90');
  await ensureDemo();
  macHeadroom(8);
  console.log('LEXCARB local is ready at http://127.0.0.1:5173');
} else if (command === 'status') {
  compose('ps');
  run('docker', ['ps', '--filter', 'label=com.supabase.cli.project=' + project, '--format', 'table {{.Names}}\t{{.Status}}']);
} else {
  if (command === 'reset' && !existsSync(marker)) throw new Error('Start this project from this checkout before resetting it.');
  if (existsSync('.local-tools/supabase')) env.LEXCARB_SUPABASE_CLI = '.local-tools/supabase';
  compose('down');
  supabase('stop');
  if (command === 'reset') {
    const expected = new Set(['supabase_db_' + project, 'supabase_storage_' + project]);
    const volumes = capture('docker', ['volume', 'ls', '--filter', 'label=com.supabase.cli.project=' + project, '--format', '{{.Name}}'])
      .split('\n').filter(name => expected.has(name));
    const backup = mkdtempSync(join('.local-tools', 'reset-'));
    for (const file of privateFiles) {
      if (existsSync(file)) renameSync(file, join(backup, file));
    }
    if (volumes.length) run('docker', ['volume', 'rm', ...volumes]);
    console.log(`Reset local data for ${project}. Previous local credentials are in ${backup}.`);
  }
}
