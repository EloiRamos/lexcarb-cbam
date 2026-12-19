import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { build } from 'vite';
import handler from '../../../api/index.ts';

const project = process.env.LEXCARB_LOCAL_PROJECT ?? 'lexcarb-local';
assert.match(project, /^lexcarb-[a-z0-9-]{1,30}$/);
assert.equal(process.env.SUPABASE_URL, 'http://127.0.0.1:55421');
const testPort = 5173;
const base = 'http://127.0.0.1:' + testPort;
const database = 'supabase_db_' + project;
const config = JSON.parse(execFileSync('docker', ['inspect', database], { encoding: 'utf8' }))[0];
assert.equal(config.Config.Labels['com.supabase.cli.project'], project);
assert.deepEqual(config.NetworkSettings.Ports['5432/tcp'], [{ HostIp: '127.0.0.1', HostPort: '55422' }]);
const credentials = JSON.parse(readFileSync('.local-users.private.json', 'utf8')).bound;
assert.equal(credentials.email, 'bound@example.test');

function sql(query) {
  return execFileSync('docker', ['exec', database, 'psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres',
    '-d', 'postgres', '-c', query], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function accountState() {
  return sql(`select jsonb_build_object(
    'users', (select jsonb_agg(jsonb_build_array(id,email,phone,raw_user_meta_data,raw_app_meta_data,
      email_confirmed_at,phone_confirmed_at,banned_until) order by id) from auth.users),
    'identities', (select jsonb_agg(to_jsonb(row) - 'last_sign_in_at' - 'updated_at' order by id) from auth.identities row),
    'factors', (select jsonb_agg(to_jsonb(row) order by id) from auth.mfa_factors row))`);
}

function auditRows(condition) {
  return Number(sql(`select count(*) from public.auth_event_records where ${condition}`));
}
const refusedRows = "event_type = 'UNAUTHENTICATED_API_REQUEST' and status_code = 401";

const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const dist = mkdtempSync(resolve('.local-tools/hosted-browser-'));
process.env.VITE_SUPABASE_URL = base;
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'lexcarb-demo-public-placeholder';
process.env.VITE_API_BASE_URL = '/api';
process.env.CORS_ALLOWED_ORIGIN = base;
const server = createServer((req, res) => {
  if (req.url?.startsWith('/auth/v1/') || req.url?.startsWith('/api/')) {
    void handler(req, res);
    return;
  }
  const path = resolve(dist, '.' + (req.url?.split('?')[0] === '/' ? '/index.html' : req.url ?? ''));
  if (!path.startsWith(dist + sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    res.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path));
  } catch {
    res.writeHead(404).end();
  }
});

async function auth(path, body, token, method = 'POST') {
  return fetch(base + '/auth/v1/' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: method !== 'GET' && method !== 'DELETE' && body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
}

async function api(path, token, method = 'GET') {
  return fetch(base + '/api/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(10_000),
  });
}

async function login() {
  const response = await auth('token?grant_type=password', credentials);
  assert.equal(response.status, 200);
  return response.json();
}

async function signOut(session) {
  const result = await auth('logout?scope=local', undefined, session.access_token);
  assert.equal(result.status, 204);
}

const refused = [
  ['POST', 'logout?scope=global'], ['POST', 'logout?scope=others'], ['POST', 'logout'],
  ['PUT', 'user'], ['GET', 'user'], ['GET', 'reauthenticate'], ['POST', 'recover'], ['POST', 'otp'],
  ['POST', 'magiclink'], ['POST', 'resend'], ['POST', 'verify'], ['POST', 'factors'],
  ['POST', 'passkeys/register'], ['POST', 'user/identities/authorize'], ['DELETE', 'user/oauth/grants'],
  ['POST', 'signup'], ['GET', 'authorize'], ['GET', 'callback'], ['POST', 'sso/saml/acs'],
  ['POST', 'oauth/token'], ['POST', 'admin/users'], ['POST', 'invite'], ['POST', 'token?grant_type=pkce'],
  ['POST', 'unknown'], ['POST', 'logout?scope=local&scope=local'], ['POST', '%74oken?grant_type=password'],
];
const reads = ['edr', 'edr/test', 'calculation', 'calculation/test', 'declaration', 'declaration/test',
  'filing', 'filing/test', 'audit-package', 'audit-package/test', 'export/zip', 'demo-workspace-state',
  'decision_log_entries', 'authorization_records', 'override_justification_records'];

let browser;
try {
  await build({ build: { outDir: dist, emptyOutDir: true } });
  server.listen(testPort, '127.0.0.1');
  await once(server, 'listening');
  const before = accountState();
  const testSession = await login();
  for (const [method, path] of refused) {
    const result = await auth(path, {}, testSession.access_token, method);
    assert.equal(result.status, 405, method + ' ' + path);
  }
  assert.equal(accountState() === before, true, 'Account identity and factors were preserved after the refusal matrix');
  await signOut(testSession);

  browser = await chromium.launch();
  async function browserSignIn(context) {
    const page = await context.newPage();
    await page.goto(base);
    await page.locator('input[type=email]').fill(credentials.email);
    await page.locator('input[type=password]').fill(credentials.password);
    const tokenResponse = page.waitForResponse(response => response.url().endsWith('/token?grant_type=password'));
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    const response = await tokenResponse;
    assert.equal(response.status(), 200);
    await page.locator('.lc-app-shell').waitFor();
    return { page, session: await response.json() };
  }

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const a = await browserSignIn(contextA);
  const b = await browserSignIn(contextB);
  const signOutsBefore = auditRows("event_type = 'SIGN_OUT'");
  const refusedAuditsBefore = auditRows(`${refusedRows} and route = '/api/auth-audit'`);
  const logout = a.page.waitForResponse(response => response.url().includes('/auth/v1/logout'));
  await a.page.getByRole('button', { name: 'Sign out', exact: true }).click();
  assert.ok((await logout).url().endsWith('?scope=local'));
  await a.page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
  assert.equal(auditRows("event_type = 'SIGN_OUT'") - signOutsBefore, 1, 'The interface sign-out recorded one event');
  assert.equal(auditRows(`${refusedRows} and route = '/api/auth-audit'`) - refusedAuditsBefore, 0,
    'The sign-out event was not refused');
  const refusalsBefore = auditRows(refusedRows);
  for (const path of reads) {
    const routeRows = auditRows(`${refusedRows} and route = '/api/${path}'`);
    assert.equal((await api(path, a.session.access_token)).status, 401, path);
    assert.equal(auditRows(`${refusedRows} and route = '/api/${path}'`) - routeRows, 1, path + ' audit row');
  }
  for (const path of ['export', 'auth-audit']) {
    assert.equal((await api(path, a.session.access_token, 'POST')).status, 401, path);
  }
  assert.equal(auditRows(refusedRows) - refusalsBefore, reads.length + 2, 'Every refused request has one audit row');
  const refresh = session => auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
  assert.equal((await refresh(a.session)).ok, false);
  assert.equal((await api('edr', b.session.access_token)).status, 200);
  const renewed = await refresh(b.session);
  assert.equal(renewed.status, 200);
  const sessionB = await renewed.json();

  const revoked = await browserSignIn(await browser.newContext());
  const id = JSON.parse(Buffer.from(revoked.session.access_token.split('.')[1], 'base64url')).session_id;
  assert.match(id, /^[a-f0-9-]{36}$/);
  sql(`delete from auth.sessions where id = '${id}'`);
  const unauthorized = revoked.page.waitForResponse(response => response.url().includes('/api/') && response.status() === 401);
  await revoked.page.reload();
  await unauthorized;
  await revoked.page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
  assert.equal((await api('edr', sessionB.access_token)).status, 200);
  const refreshedAgain = await refresh(sessionB);
  assert.equal(refreshedAgain.status, 200);
  await signOut(await refreshedAgain.json());

  await signOut(await login());
  assert.equal(accountState() === before, true, 'Fresh sign-in and session tests preserved account identity');
  console.log(`AI-2/3: ${refused.length} Auth operations refused and account state preserved. SI-2/3: browser sign-out and 401 handling isolate sessions. Audit: one sign-out event and one row per refusal.`);
} finally {
  await browser?.close();
  if (server.listening) await new Promise(resolve => server.close(resolve));
  rmSync(dist, { recursive: true, force: true });
}
