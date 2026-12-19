import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { computeHash } from '../../../src/artifacts/hash.ts';

const project = process.env.LEXCARB_LOCAL_PROJECT;
assert.match(project ?? '', /^lexcarb-[a-z0-9-]{1,30}$/);
assert.notEqual(project, 'lexcarb-local');
assert.equal(process.env.SUPABASE_URL, 'http://127.0.0.1:55421');
const fixture = process.env.LEXCARB_FIXTURE_ID;
assert.match(fixture ?? '', /^[a-zA-Z0-9-]{1,24}$/);
const base = 'http://127.0.0.1:5173/api';
const database = 'supabase_db_' + project;
const gateway = 'supabase_kong_' + project;
const credentials = JSON.parse(readFileSync('.local-users.private.json', 'utf8'));
assert.equal(credentials.bound.email, 'bound@example.test');
assert.equal(credentials.unbound.email, 'unbound@example.test');

const local = process.env.SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const directClient = () => createClient(local, key, options);
const admin = createClient(local, serviceKey, options);

const capture = (program, argv) => execFileSync(program, argv, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
}).trim();
const docker = (...argv) => capture('docker', argv);
const compose = (...argv) => docker('compose', '--project-name', project, ...argv);
// Let pending HTTP sockets close while the child stops or replaces the services.
function run(program, argv) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, argv, { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${program} failed with ${signal ?? code}`));
    });
  });
}
const command = verb => run(process.execPath, ['scripts/local-container.mjs', ...verb]);
const inspect = name => JSON.parse(docker('inspect', name))[0];
assert.equal(inspect(database).Config.Labels['com.supabase.cli.project'], project);
assert.equal(inspect(gateway).Config.Labels['com.supabase.cli.project'], project);

function sql(query) {
  return docker('exec', database, 'psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres', '-c', query);
}

async function signIn(alias = 'bound') {
  const auth = directClient();
  const result = await auth.auth.signInWithPassword(credentials[alias]);
  assert.ok(result.data.session, 'Synthetic account sign-in succeeded');
  return { auth, session: result.data.session };
}

async function request(path, token, endpoint = base, method = 'GET') {
  return fetch(endpoint + path, {
    method,
    headers: token ? { Authorization: 'Bearer ' + token } : undefined,
    signal: AbortSignal.timeout(10_000),
  });
}

const streams = ['emissions_data_records', 'calculation_runs', 'declarations', 'filing_outputs',
  'audit_evidence_packages', 'decision_log_entries', 'authorization_records', 'override_justification_records'];
const digest = value => createHash('sha256').update(value).digest('hex');
function fingerprint() {
  const content = Object.fromEntries(streams.map(table => {
    const rows = JSON.parse(sql(`select coalesce(jsonb_agg(to_jsonb(row) order by insert_seq), '[]') from public.${table} row`));
    return [table, { rows: rows.length, digest: digest(JSON.stringify(rows)) }];
  }));
  const accounts = sql(`select jsonb_agg(jsonb_build_array(id,email,phone,raw_user_meta_data,
    raw_app_meta_data,email_confirmed_at,banned_until) order by id) from auth.users`);
  return { content, accounts: digest(accounts) };
}

const filingId = 'FO-SYNTHETIC-' + fixture;
const packageId = 'AEP-SYNTHETIC-' + fixture;
const zipPath = '/export/zip?' + new URLSearchParams({ filing_id: filingId, audit_package_id: packageId });
async function zip(token, endpoint) {
  const result = await request(zipPath, token, endpoint);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type'), 'application/zip');
  return Buffer.from(await result.arrayBuffer());
}

test('LD-3 accepts the bound synthetic account and refuses other API sessions', async () => {
  const bound = await signIn();
  const unbound = await signIn('unbound');
  try {
    assert.equal((await request('/edr', bound.session.access_token)).status, 200);
    for (const token of [undefined, 'malformed-test-token', unbound.session.access_token]) {
      assert.equal((await request('/edr', token)).status, 401);
    }
  } finally {
    await bound.auth.auth.signOut({ scope: 'local' });
    await unbound.auth.auth.signOut({ scope: 'local' });
  }
});

test('LD-5 preserves stored artifact hashes and direct API ZIP bytes', async () => {
  const { auth, session } = await signIn();
  const { handleRequest } = await import('../../../src/api/server.ts');
  const server = createServer(handleRequest).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    for (const path of ['/filing/' + filingId, '/audit-package/' + packageId]) {
      const result = await request(path, session.access_token);
      assert.equal(result.status, 200);
      const record = await result.json();
      assert.equal(record.integrity_hash, computeHash(record, 'integrity_hash'));
    }
    const containerBytes = await zip(session.access_token);
    const hostBytes = await zip(session.access_token, 'http://127.0.0.1:' + server.address().port + '/api');
    assert.ok(containerBytes.equals(hostBytes), 'ZIP bytes match the direct API');
    console.log('LD-5 ZIP SHA-256 ' + digest(containerBytes));
  } finally {
    await auth.auth.signOut({ scope: 'local' });
    await new Promise(resolve => server.close(resolve));
  }
});

test('LD-6 and LD-7 start and restart without changing records or accounts', async () => {
  const before = fingerprint();
  const { auth, session } = await signIn();
  const originalZip = digest(await zip(session.access_token));
  await auth.auth.signOut({ scope: 'local' });

  async function check() {
    assert.deepEqual(fingerprint(), before);
    const { auth, session } = await signIn();
    try {
      assert.equal(digest(await zip(session.access_token)), originalZip);
    } finally {
      await auth.auth.signOut({ scope: 'local' });
    }
  }

  await command(['up']);
  await check();
  await run('docker', ['compose', '--project-name', project, 'restart']);
  await run('docker', ['compose', '--project-name', project, 'up', '--detach', '--no-build', '--wait', '--wait-timeout', '90']);
  await check();
  await command(['down']);
  await command(['up']);
  await check();
  console.log('LD-6/7 row counts and digests ' + JSON.stringify(before.content));
});

test('LD-9 verifies running container isolation and published ports', () => {
  for (const service of ['web', 'api']) {
    const { Config, HostConfig, NetworkSettings, State } = inspect(compose('ps', '-q', service));
    assert.equal(State.Health.Status, 'healthy');
    assert.ok(!['', '0', 'root'].includes(Config.User.split(':')[0]));
    assert.equal(HostConfig.ReadonlyRootfs, true);
    assert.deepEqual(HostConfig.CapDrop, ['ALL']);
    assert.ok(HostConfig.SecurityOpt.includes('no-new-privileges:true'));
    assert.equal(HostConfig.Privileged, false);
    assert.ok(HostConfig.PidsLimit > 0 && HostConfig.Memory > 0);
    assert.ok(HostConfig.Tmpfs['/tmp']);
    assert.ok(!(HostConfig.Binds ?? []).some(bind => bind.includes('docker.sock')));
    const published = Object.values(NetworkSettings.Ports ?? {}).flat().filter(Boolean);
    assert.deepEqual(published, service === 'web' ? [{ HostIp: '127.0.0.1', HostPort: '5173' }] : []);
    if (service === 'api') assert.match(HostConfig.NetworkMode, /^container:/);
  }
  for (const id of docker('ps', '-q', '--filter', 'label=com.supabase.cli.project=' + project).split('\n')) {
    const published = Object.values(inspect(id).NetworkSettings.Ports ?? {}).flat().filter(Boolean);
    assert.ok(published.every(({ HostIp }) => HostIp === '127.0.0.1'));
  }
});

test('LD-10 scans image configuration, history, and application files for private material', () => {
  const privateValues = [serviceKey, credentials.bound.password, credentials.unbound.password, process.cwd()];
  for (const service of ['api', 'web']) {
    const image = project + '-' + service;
    const metadata = docker('image', 'inspect', image) + docker('history', '--no-trunc', image);
    assert.ok(privateValues.every(value => !metadata.includes(value)), 'Image history contains private material');
    const root = service === 'api' ? '/app' : '/usr/share/nginx/html';
    const result = spawnSync('docker', ['run', '--rm', '--interactive', '--network', 'none',
      '--read-only', '--entrypoint', '/bin/sh', image, '-ec',
      'test -z "$(find "$1" -name ".env*" -o -name "*.private.*" -o -name .git -o -path "$1/tests")"; ' +
      'grep -r -q -F -f /dev/stdin "$1" && exit 40; rc=$?; test "$rc" -eq 1',
      'scan-image', root], { input: privateValues.join('\n') + '\n', stdio: ['pipe', 'ignore', 'ignore'] });
    assert.equal(result.status, 0, 'Only allowed application files appear in the image');
  }
  const web = docker('run', '--rm', '--network', 'none', '--entrypoint', '/bin/sh', project + '-web',
    '-ec', 'grep -r -q -F -- "$1" /usr/share/nginx/html && echo present', 'check-public-key', key);
  assert.equal(web, 'present');
});

if (process.env.LEXCARB_CONTAINER_CI === '1') {
  assert.equal(process.env.CI, 'true');
  assert.equal(project, 'lexcarb-container-ci');

  test('LD-8 checks session revocation and ban through the application containers', async () => {
    const one = await signIn();
    const two = await signIn();
    const routes = {
      GET: ['edr', 'edr/test', 'calculation', 'calculation/test', 'declaration', 'declaration/test',
        'filing', 'filing/test', 'audit-package', 'audit-package/test', 'export/zip', 'demo-workspace-state',
        'decision_log_entries', 'authorization_records', 'override_justification_records'],
      POST: ['edr/batch', 'edr', 'calculation', 'declaration', 'generate-filing', 'generate-audit-package',
        'export', 'full-pipeline', 'demo-load-atomic', 'demo-reset-runtime', 'governance/decision',
        'governance/authorization', 'governance/override', 'auth-audit'],
    };
    const denied = async token => {
      for (const [method, paths] of Object.entries(routes)) {
        for (const path of paths) {
          assert.equal((await request('/' + path, token, base, method)).status, 401, method + ' ' + path);
        }
      }
    };
    const id = two.session.user.id;
    const setBan = async duration => assert.equal((await admin.auth.admin.updateUserById(id, { ban_duration: duration })).error, null);
    try {
      await one.auth.auth.signOut({ scope: 'local' });
      await denied(one.session.access_token);
      assert.equal((await request('/edr', two.session.access_token)).status, 200);
      const three = await signIn();
      const sessionId = JSON.parse(Buffer.from(three.session.access_token.split('.')[1], 'base64url')).session_id;
      assert.match(sessionId, /^[a-f0-9-]{36}$/);
      sql(`delete from auth.sessions where id = '${sessionId}'`);
      await denied(three.session.access_token);
      await setBan('1h');
      await denied(two.session.access_token);
    } finally {
      await setBan('none');
      await two.auth.auth.signOut({ scope: 'local' });
    }
  });

  async function health(expected) {
    for (let attempt = 0; attempt < 30; attempt++) {
      if (inspect(compose('ps', '-q', 'api')).State.Health.Status === expected) return;
      await delay(1_000);
    }
    assert.fail('API container did not become ' + expected);
  }

  test('LD-11 refuses requests while Supabase is unavailable, then recovers', async () => {
    const { auth, session } = await signIn();
    try {
      docker('stop', gateway);
      await health('unhealthy');
      assert.equal((await request('/edr', session.access_token)).status, 401);
    } finally {
      docker('start', gateway);
    }
    await health('healthy');
    assert.equal((await request('/edr', session.access_token)).status, 200);
    await auth.auth.signOut({ scope: 'local' });
  });

  test('LD-12 backs up, resets and restores the disposable project', async () => {
    const before = fingerprint();
    const wrong = spawnSync(process.execPath, ['scripts/local-container.mjs', 'reset', '--confirm', 'wrong']);
    assert.notEqual(wrong.status, 0);
    assert.deepEqual(fingerprint(), before);
    const backup = mkdtempSync(resolve('.local-tools/volume-backup-'));
    const image = project + '-web';
    const names = ['supabase_db_' + project, 'supabase_storage_' + project];
    const files = ['.env.local', '.local-users.private.json'];
    const archive = (name, action) => docker('run', '--rm', '--network', 'none',
      '--user', '0:0', '--entrypoint', '/bin/tar',
      '--mount', 'type=volume,source=' + name + ',target=/data' + (action === 'create' ? ',readonly' : ''),
      '--mount', 'type=bind,source=' + backup + ',target=/backups',
      image, action === 'create' ? '-cpf' : '-xpf', '/backups/' + name + '.tar', '-C', '/data', ...action === 'create' ? ['.'] : []);
    try {
      for (const file of files) writeFileSync(join(backup, file), readFileSync(file), { mode: 0o600, flag: 'wx' });
      await command(['down']);
      for (const name of names) {
        assert.equal(inspect(name).Labels['com.supabase.cli.project'], project);
        archive(name, 'create');
      }
      await command(['reset', '--confirm', project]);
      for (const name of names) assert.notEqual(spawnSync('docker', ['volume', 'inspect', name]).status, 0);
      assert.notEqual(spawnSync('test', ['-e', '.env.local']).status, 0);
      for (const name of names) {
        docker('volume', 'create', '--label', 'com.supabase.cli.project=' + project, name);
        archive(name, 'extract');
      }
      for (const file of files) writeFileSync(file, readFileSync(join(backup, file)), { mode: 0o600, flag: 'wx' });
      await command(['up']);
      assert.deepEqual(fingerprint(), before);
      const { auth, session } = await signIn();
      assert.equal((await request('/edr', session.access_token)).status, 200);
      await auth.auth.signOut({ scope: 'local' });
    } finally {
      rmSync(backup, { recursive: true, force: true });
    }
  });
}
