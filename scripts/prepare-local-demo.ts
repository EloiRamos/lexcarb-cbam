import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const project = process.env.LEXCARB_LOCAL_PROJECT ?? 'lexcarb-local';
if (!/^lexcarb-[a-z0-9-]{1,30}$/.test(project)) throw new Error('Invalid local project name.');
const url = 'http://127.0.0.1:55421';
const credentialsPath = '.local-users.private.json';
const docker = (args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();

for (const [service, port] of [['kong', '55421'], ['db', '55422']]) {
  const [container] = JSON.parse(docker(['inspect', 'supabase_' + service + '_' + project]));
  const ports = Object.values(container.NetworkSettings.Ports).flat().filter(Boolean) as {
    HostIp: string;
    HostPort: string;
  }[];
  if (!container.State.Running || container.Config.Labels['com.supabase.cli.project'] !== project ||
      ports.length !== 1 || ports[0]?.HostIp !== '127.0.0.1' || ports[0]?.HostPort !== port) {
    throw new Error('Expected the isolated loopback LexCarb stack.');
  }
}
const status = JSON.parse(execFileSync(process.execPath, ['scripts/local-supabase.mjs', 'status'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
}));
if (status.API_URL !== url || typeof status.ANON_KEY !== 'string' || typeof status.SERVICE_ROLE_KEY !== 'string') {
  throw new Error('Unexpected local Auth configuration.');
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, status.SERVICE_ROLE_KEY, options);
const auth = createClient(url, status.ANON_KEY, options);
const aliases = ['bound', 'unbound'] as const;
type User = { email: string; password: string };
const saved: Record<typeof aliases[number], User> = existsSync(credentialsPath)
  ? JSON.parse(readFileSync(credentialsPath, 'utf8'))
  : Object.fromEntries(aliases.map(alias => [
    alias, { email: alias + '@example.test', password: randomBytes(24).toString('hex') },
  ])) as Record<typeof aliases[number], User>;

for (const alias of aliases) {
  if (saved[alias]?.email !== alias + '@example.test' || !/^[a-f0-9]{48}$/.test(saved[alias]?.password ?? '')) {
    throw new Error('Unexpected disposable credentials.');
  }
}
if (!existsSync(credentialsPath)) {
  writeFileSync(credentialsPath, JSON.stringify(saved, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
}

let boundId = '';
for (const alias of aliases) {
  const credentials = saved[alias];
  let result = await auth.auth.signInWithPassword(credentials);
  if (result.error?.code === 'invalid_credentials') {
    const created = await admin.auth.admin.createUser({ ...credentials, email_confirm: true });
    if (created.error) throw new Error('Could not provision ' + alias + ' local account.');
    result = await auth.auth.signInWithPassword(credentials);
  }
  if (result.error || !result.data.user) throw new Error('Could not authenticate ' + alias + ' local account.');
  if (alias === 'bound') boundId = result.data.user.id;
}

const env = {
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
  SUPABASE_URL: url,
  SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
  AUTHORIZED_SUBJECT_ID: boundId,
  AUTH_REQUIRED: 'true',
  CORS_ALLOWED_ORIGIN: 'http://127.0.0.1:5173',
  PORT: '3456',
  PLAYWRIGHT_BASE_URL: 'http://127.0.0.1:5173',
};
const serialized = Object.entries(env).map(([key, value]) => key + '=' + value).join('\n') + '\n';
if (existsSync('.env.local')) {
  if (readFileSync('.env.local', 'utf8') !== serialized) {
    throw new Error('Existing .env.local differs. Move the file before provisioning this disposable instance.');
  }
} else {
  writeFileSync('.env.local', serialized, { mode: 0o600, flag: 'wx' });
}
console.log('Prepared bound and unbound disposable local accounts.');
