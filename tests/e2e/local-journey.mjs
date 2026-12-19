import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { utils, write } from 'xlsx';

const credentials = JSON.parse(await readFile('.local-users.private.json', 'utf8')).bound;
const prefix = process.env.LEXCARB_FIXTURE_ID ?? randomBytes(5).toString('hex');
assert.match(prefix, /^[a-zA-Z0-9-]{1,24}$/);
const base = 'http://127.0.0.1:5173';
const ids = Object.fromEntries(['EDR', 'CR', 'PD', 'FO', 'AEP', 'AUTH', 'HUMAN', 'OVR'].map(value => [value, value + '-SYNTHETIC-' + prefix]));
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true });
const page = await context.newPage();
const visited = [];
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));

async function openTab(name) {
  await page.locator('.lc-sidebar-nav button').filter({ hasText: name }).click();
}

async function submit(path, name, status = 200) {
  const wait = page.waitForResponse(response => new URL(response.url()).pathname === '/api/' + path && response.request().method() === 'POST');
  await page.getByRole('button', { name, exact: true }).click();
  const response = await wait;
  assert.equal(response.status(), status, path);
  visited.push([path, status]);
  return response.json();
}

function panel(heading) {
  return page.getByText(heading, { exact: true }).locator('xpath=../..');
}

async function fill(scope, selector, values) {
  const fields = scope.locator(selector);
  assert.equal(await fields.count(), values.length, selector);
  for (const [index, value] of values.entries()) {
    if (value !== null) await fields.nth(index).fill(value);
  }
}

async function viewportCheck() {
  for (const width of [1440, 1024, 1023, 769, 768, 767, 375, 320]) {
    await page.setViewportSize({ width, height: width < 768 ? 667 : 1024 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Root overflow at ' + width);
  }
  await page.setViewportSize({ width: 1440, height: 1024 });
}

try {
  await page.goto(base);
  await page.locator('input[type=email]').fill(credentials.email);
  await page.locator('input[type=password]').fill(credentials.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.locator('.lc-app-shell').waitFor();
  assert.equal(await page.getByText('Acme Corporation', { exact: true }).count(), 0);

  const importRows = [
    ['record_id', 'importer_id', 'supplier_id', 'declared_value', 'declared_unit'],
    [ids.EDR, 'SYNTHETIC-IMPORTER', 'SYNTHETIC-SUPPLIER', 125, 'tonnes'],
  ];
  const book = utils.book_new();
  utils.book_append_sheet(book, utils.aoa_to_sheet(importRows), 'Synthetic');
  for (const [name, mimeType, buffer] of [
    ['synthetic.csv', 'text/csv', Buffer.from(importRows.map(row => row.join(',')).join('\n'))],
    ['synthetic.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', write(book, { type: 'buffer', bookType: 'xlsx' })],
  ]) {
    await openTab('Import');
    await page.locator('input[type=file]').setInputFiles({ name, mimeType, buffer });
    await page.getByRole('button', { name: 'Confirm Import Batch' }).click();
    await page.getByText('Mapped Fields', { exact: true }).waitFor();
    visited.push([name, 'local batch confirmed']);
    await page.getByRole('button', { name: 'Upload New File' }).click();
  }

  await openTab('EDR');
  await fill(page, '.edf-fields-group input', [
    ids.EDR, 'SYNTHETIC-IMPORTER', 'SYNTHETIC-SUPPLIER', '125', 'tonnes', 'direct', '1.28',
    'tCO2/tonne', 'Synthetic factor set 01', 'tCO2', '2026-03-31T12:00:00Z',
  ]);
  assert.equal((await submit('edr', 'Confirm Record')).record_id, ids.EDR);
  await viewportCheck();

  await openTab('Calculation');
  await page.locator('summary').filter({ hasText: 'Run calculation' }).click();
  await page.locator('select[name=record_id]').selectOption(ids.EDR);
  await page.getByLabel('Calculation ID', { exact: true }).fill(ids.CR);
  await page.getByLabel('Calculation timestamp (UTC)').fill('2026-04-01T10:00:00Z');
  await page.getByLabel('Methodology ID').fill('SYNTHETIC-METHOD');
  const calculation = await submit('calculation', 'Run calculation');
  assert.equal(calculation.steps[0].output_value, 160);

  await openTab('Declaration');
  const declaration = panel('GENERATE DECLARATION');
  await declaration.locator('select').selectOption(ids.CR);
  await fill(declaration, 'input', [ids.PD, '2026-04-01T11:00:00Z', null, null, 'SYNTHETIC-IMPORTER', 'Synthetic steel', 'Declared activity multiplied by declared factor']);
  assert.equal((await submit('declaration', 'Generate Declaration')).declaration_id, ids.PD);

  await openTab('Filing');
  const filing = panel('GENERATE FILING OUTPUT');
  await filing.locator('select').selectOption(ids.PD);
  await fill(filing, 'input', [ids.FO, '2026-04-01T12:00:00Z', '2026-01-01', '2026-03-31', 'SYNTHETIC-REFERENCE', '2026-03-31', null, null]);
  assert.equal((await submit('generate-filing', 'Generate Filing Output')).filing_id, ids.FO);

  async function fillAudit() {
    await openTab('Audit Package');
    const audit = page.locator('#audit-generate-section');
    await audit.locator('select').first().selectOption(ids.FO);
    await fill(audit.locator('.audit-gen-grid'), 'input', [ids.AEP, '2026-04-01T14:00:00Z', null, null]);
  }
  await fillAudit();
  await page.getByRole('button', { name: 'Confirm Empty Selection' }).click();
  await submit('generate-audit-package', 'Generate Audit Package', 400);

  await openTab('Governance');
  const decision = panel('GOVERNANCE DECISION CONFIRMATION');
  await fill(decision, 'input', [ids.HUMAN, 'IMPORTER', 'record_review', ids.FO, 'FilingOutput', '2026-04-01T12:30:00Z']);
  await fill(decision, 'textarea', ['Synthetic fixture inspected', '']);
  await submit('governance/decision', 'Confirm Decision');

  await fill(panel('GOVERNANCE AUTHORIZATION CONFIRMATION'), 'input', [
    ids.AUTH, 'IMPORTER', 'sign_off', ids.FO, 'FilingOutput', '2026-04-01T13:00:00Z',
  ]);
  await submit('governance/authorization', 'Confirm Authorization');

  const override = panel('GOVERNANCE OVERRIDE CONFIRMATION');
  await fill(override, 'input', [ids.OVR, 'IMPORTER', '2026-04-01T13:10:00Z', ids.FO, 'FilingOutput']);
  await override.locator('textarea').fill('Synthetic fixture override');
  await submit('governance/override', 'Confirm Override');

  await fillAudit();
  for (const [name, id] of [['Decisions', ids.HUMAN], ['Authorizations', ids.AUTH], ['Overrides', ids.OVR]]) {
    await page.getByPlaceholder('search by id/type/timestamp').fill(id);
    const checkbox = page.getByRole('checkbox', { name: new RegExp('^' + id + ' —') });
    if (!(await checkbox.isVisible())) await page.getByRole('button', { name: 'Show ' + name, exact: true }).click();
    await checkbox.check();
  }
  const audit = await submit('generate-audit-package', 'Generate Audit Package');
  assert.equal(audit.filing_output_id, ids.FO);
  assert.ok(audit.authorization_records.some(row => row.authorization_id === ids.AUTH));

  await page.reload();
  await page.locator('.lc-app-shell').waitFor();
  await openTab('Export');
  const filingRow = page.locator('.exp-summary-row').filter({ hasText: 'RAW ID ' + ids.FO });
  await filingRow.getByRole('button', { name: /open-detail/ }).click();
  await page.locator('.exp-source-select').nth(1).selectOption(ids.AEP);
  const digests = [];
  for (let index = 0; index < 2; index++) {
    const promisedDownload = page.waitForEvent('download');
    await page.locator('.exp-primary-download').click();
    const download = await promisedDownload;
    digests.push(createHash('sha256').update(await readFile(await download.path())).digest('hex'));
  }
  assert.equal(digests[0], digests[1]);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify({ visited, zipSha256: digests[0], retrievedAfterReload: true, signedOut: true }));
} finally {
  await browser.close();
}
