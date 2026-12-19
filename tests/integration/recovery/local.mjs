import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test, after, before } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { computeHash } from "../../../src/artifacts/hash.ts";

const url = "http://127.0.0.1:55421";
const project = process.env.LEXCARB_LOCAL_PROJECT ?? "lexcarb-local";
assert.match(project, /^lexcarb-[a-z0-9-]{1,30}$/);
const container = "supabase_db_" + project;
const credentials = JSON.parse(readFileSync(".local-users.private.json", "utf8"));
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_PUBLISHABLE_KEY, AUTHORIZED_SUBJECT_ID } = process.env;
assert.equal(SUPABASE_URL, url);
assert.equal(credentials.bound.email, "bound@example.test");
assert.equal(credentials.unbound.email, "unbound@example.test");
assert.match(AUTHORIZED_SUBJECT_ID, /^[0-9a-f-]{36}$/);
const [database] = JSON.parse(execFileSync("docker", ["inspect", container], { encoding: "utf8" }));
assert.equal(database.Config.Labels["com.supabase.cli.project"], project);
assert.deepEqual(database.NetworkSettings.Ports["5432/tcp"], [{ HostIp: "127.0.0.1", HostPort: "55422" }]);
assert.equal(execFileSync("docker", ["inspect", "--format", "{{.Config.Image}}", "supabase_auth_" + project], {
  encoding: "utf8",
}).trim().split(":").at(-1), "v2.188.1");

function sql(query) {
  return execFileSync("docker", ["exec", container, "psql", "-XAt", "-v", "ON_ERROR_STOP=1",
    "-U", "postgres", "-d", "postgres", "-c", query], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

const client = (key = VITE_SUPABASE_PUBLISHABLE_KEY) => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const admin = client(SUPABASE_SERVICE_ROLE_KEY);
async function signIn(alias) {
  const auth = client();
  const result = await auth.auth.signInWithPassword(credentials[alias]);
  assert.equal(result.error, null);
  const { access_token, expires_at } = result.data.session;
  const claims = JSON.parse(Buffer.from(access_token.split(".")[1], "base64url").toString("utf8"));
  assert.match(claims.session_id, /^[0-9a-f-]{36}$/);
  assert.ok(expires_at > Date.now() / 1000 + 300);
  return { auth, token: access_token, session: claims.session_id, user: result.data.user.id };
}

const routes = {
  GET: ["edr", "edr/test", "calculation", "calculation/test", "declaration", "declaration/test",
    "filing", "filing/test", "audit-package", "audit-package/test", "export/zip", "demo-workspace-state",
    "decision_log_entries", "authorization_records", "override_justification_records"],
  POST: ["edr/batch", "edr", "calculation", "declaration", "generate-filing", "generate-audit-package",
    "export", "full-pipeline", "demo-load-atomic", "demo-reset-runtime", "governance/decision",
    "governance/authorization", "governance/override", "auth-audit"],
};
const streams = ["emissions_data_records", "calculation_runs", "declarations", "filing_outputs",
  "audit_evidence_packages", "decision_log_entries", "authorization_records", "override_justification_records"];
function counts() {
  return sql("select " + streams.map(name => "(select count(*) from public." + name + ")").join(","));
}

let server;
let base;
before(async () => {
  const { handleRequest } = await import("../../../src/api/server.ts");
  server = createServer(handleRequest).listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/";
});
after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function request(path, token, body) {
  const response = await fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  return { status: response.status, body: await response.json() };
}

async function deniedEverywhere(token) {
  const before = counts();
  for (const [method, paths] of Object.entries(routes)) {
    for (const path of paths) {
      const result = await request(path, token, method === "POST" ? {} : undefined);
      assert.equal(result.status, 401, method + " " + path);
      assert.equal(result.body.error.code, "UNAUTHENTICATED");
    }
  }
  assert.equal(counts(), before);
}

test("bound membership, expiry, logout, session deletion and immediate bans", async () => {
  const bound = await signIn("bound");
  const second = await signIn("bound");
  const unbound = await signIn("unbound");
  assert.equal(bound.user, AUTHORIZED_SUBJECT_ID);
  assert.equal((await request("edr", bound.token)).status, 200);
  assert.equal((await request("health")).status, 200);
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const base64 = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const foreignHeader = base64({ alg: "ES256", typ: "JWT", kid: randomUUID() });
  const foreignClaims = base64({
    iss: "https://foreign.example.test/auth/v1", aud: "authenticated",
    sub: unbound.user, session_id: unbound.session, exp: Math.floor(Date.now() / 1000) + 3600,
  });
  const foreignMessage = foreignHeader + "." + foreignClaims;
  const foreignSignature = sign("sha256", Buffer.from(foreignMessage), { key: privateKey, dsaEncoding: "ieee-p1363" });
  const foreign = foreignMessage + "." + foreignSignature.toString("base64url");
  for (const token of [undefined, "malformed-test-token", VITE_SUPABASE_PUBLISHABLE_KEY, unbound.token, foreign]) {
    await deniedEverywhere(token);
  }

  const lookup = (session, user) => ({ p_session_id: session, p_user_id: user });
  const result = await admin.rpc("lexcarb_session_is_live", lookup(bound.session, bound.user));
  assert.equal(result.error, null);
  assert.equal(result.data, true);
  for (const session of [unbound.session, randomUUID(), "00000000-0000-0000-0000-000000000000"]) {
    const different = await admin.rpc("lexcarb_session_is_live", lookup(session, bound.user));
    assert.equal(different.error, null);
    assert.equal(different.data, false);
  }
  for (const caller of [client(), unbound.auth, bound.auth]) {
    const denied = await caller.rpc("lexcarb_session_is_live", lookup(bound.session, bound.user));
    assert.equal(denied.error?.code, "42501");
  }
  assert.equal((await admin.schema("lexcarb_private").rpc("session_is_live", lookup(bound.session, bound.user))).error?.code,
    "PGRST106");

  sql("update auth.sessions set not_after = now() - interval '1 minute' where id = '" + bound.session + "'");
  assert.equal((await request("edr", bound.token)).status, 401);
  sql("update auth.sessions set not_after = now() + interval '10 minutes' where id = '" + bound.session + "'");
  assert.equal((await request("edr", bound.token)).status, 200);
  try {
    assert.equal((await admin.auth.admin.updateUserById(bound.user, { ban_duration: "1h" })).error, null);
    const banned = await admin.auth.getUser(bound.token);
    assert.equal(banned.error, null);
    assert.ok(Date.parse(banned.data.user.banned_until) > Date.now());
    await deniedEverywhere(bound.token);
  } finally {
    assert.equal((await admin.auth.admin.updateUserById(bound.user, { ban_duration: "none" })).error, null);
  }
  assert.equal((await request("edr", bound.token)).status, 200);
  assert.equal((await bound.auth.auth.signOut({ scope: "local" })).error, null);
  await deniedEverywhere(bound.token);
  assert.equal((await request("edr", second.token)).status, 200);
  sql("delete from auth.sessions where id = '" + second.session + "'");
  await deniedEverywhere(second.token);
  assert.equal((await request("edr", (await signIn("bound")).token)).status, 200);
});

test("session helpers have a fixed security context and least-privilege ACLs", () => {
  assert.equal(sql(`
    select n.nspname, p.proname, pg_get_userbyid(p.proowner), p.prosecdef, p.provolatile,
      p.proconfig = array['search_path=""'], has_function_privilege('anon', p.oid, 'execute'),
      has_function_privilege('authenticated', p.oid, 'execute'),
      has_function_privilege('service_role', p.oid, 'execute'),
      exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE')
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname, p.proname) in (('lexcarb_private', 'session_is_live'), ('public', 'lexcarb_session_is_live'))
    order by n.nspname
  `), "lexcarb_private|session_is_live|postgres|t|s|t|f|f|t|f\npublic|lexcarb_session_is_live|postgres|f|s|t|f|f|t|f");
  assert.equal(sql(`
    select has_schema_privilege('anon', 'lexcarb_private', 'usage'),
      has_schema_privilege('authenticated', 'lexcarb_private', 'usage'),
      has_schema_privilege('service_role', 'lexcarb_private', 'usage'),
      has_table_privilege('service_role', 'auth.sessions', 'select'),
      has_table_privilege('service_role', 'auth.users', 'select')
  `), "f|f|t|f|f");
});

function pdfReproducibility(filing, audit) {
  const outputs = new Map();
  for (const TZ of ["UTC", "Europe/Lisbon", "America/New_York", "Asia/Tokyo"]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const serialized = execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
        import { readFileSync } from "node:fs";
        import { exportFilingOutputPdf, exportAuditPackagePdf, exportCombinedPdf } from "./src/export/exportPdf.ts";
        const [filing, audit] = JSON.parse(readFileSync(0, "utf8"));
        console.log(JSON.stringify([exportFilingOutputPdf(filing), exportAuditPackagePdf(audit), exportCombinedPdf(filing, audit)]
          .map(bytes => Buffer.from(bytes).toString("base64"))));
      `], { encoding: "utf8", env: { ...process.env, TZ }, input: JSON.stringify([filing, audit]) });
      const names = ["filing", "audit", "combined"];
      JSON.parse(serialized).forEach((value, index) => {
        const name = names[index];
        const bytes = Buffer.from(value, "base64");
        assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
        if (outputs.has(name)) assert.ok(bytes.equals(outputs.get(name)), name + " PDF in " + TZ);
        else outputs.set(name, bytes);
      });
    }
  }
  for (const [name, bytes] of outputs) {
    console.log(name + " PDF SHA-256 " + createHash("sha256").update(bytes).digest("hex"));
  }
}

test("stored decision effects, governance boundaries and PDF bytes from stored records", async () => {
  const { token } = await signIn("bound");
  const timestamp = "2026-03-31T12:00:00Z";
  const suffix = "SYNTHETIC-RECOVERY" + (process.env.LEXCARB_TEST_FIXTURE ?? "");
  assert.match(suffix, /^[A-Z0-9-]+$/);
  const recordInput = {
    record_id: "EDR-" + suffix, importer_id: "SYNTHETIC-IMPORTER", supplier_id: "SYNTHETIC-SUPPLIER",
    declared_value: 125, declared_unit: "tonnes", declared_source_type: "direct", declared_emission_factor: 1.28,
    declared_emission_factor_unit: "tCO2/tonne", declared_emission_factor_source: "Synthetic factor",
    declared_result_unit: "tCO2", declaration_timestamp: timestamp, supersedes_record_id: null, superseded_at: null,
  };
  const expectedSystemId = "DLE-edr-" + recordInput.record_id;
  const decision = {
    log_id: "HUMAN-" + suffix, actor_role: "importer", action_description: "Synthetic review", action_type: "record_review",
    timestamp, justification_text: null, entity_reference_id: null, entity_reference_type: null,
  };
  async function accepted(path, input) {
    const result = await request(path, token, input);
    assert.equal(result.status, 200, path + " " + result.body.error?.code);
    return result.body;
  }
  const rejected = async (path, body) => {
    const previous = counts();
    assert.equal((await request(path, token, body)).status, 400, path);
    assert.equal(counts(), previous, path);
  };
  await rejected("governance/decision", { ...decision, actor_role: " SyStEm " });
  await rejected("governance/decision", { ...decision, log_id: expectedSystemId });
  await rejected("governance/decision", {
    ...decision, entity_reference_id: recordInput.record_id, entity_reference_type: "EmissionsDataRecord",
  });
  const edr = await accepted("edr", recordInput);
  const contextualId = "EDR-" + suffix + "-CONTEXT";
  const contextual = await admin.from("emissions_data_records").insert({
    record_id: contextualId,
    payload_json_text: JSON.stringify({ ...edr, record_id: contextualId, demo_context_id: "DEMO-SYNTHETIC" }),
  });
  assert.equal(contextual.error, null);
  await rejected("edr", {
    ...recordInput, record_id: "EDR-" + suffix + "-OTHER-CONTEXT",
    supersedes_record_id: contextualId, superseded_at: timestamp,
  });
  const human = { ...decision, entity_reference_id: edr.record_id, entity_reference_type: "EmissionsDataRecord" };
  assert.deepEqual(await accepted("governance/decision", human), human);
  const decisions = await accepted("decision_log_entries");
  assert.deepEqual(decisions.find(row => row.log_id === human.log_id), human);
  const system = decisions.find(row => row.log_id === expectedSystemId);
  assert.equal(system?.actor_role, "system");
  assert.equal(system.entity_reference_id, edr.record_id);

  const calculation = {
    calculation_id: "CR-" + suffix, records: [edr], created_at: timestamp, methodology_id: "SYNTHETIC-METHOD",
    assumption_ids: [],
  };
  await rejected("calculation", { ...calculation, records: [{ ...edr, declared_value: 126 }] });
  await rejected("edr", {
    ...recordInput, record_id: "EDR-" + suffix + "-MISSING",
    supersedes_record_id: "EDR-ABSENT", superseded_at: timestamp,
  });
  const { run } = await accepted("calculation", calculation);
  const declaration = await accepted("declaration", {
    calculation_run: run, declaration_id: "PD-" + suffix, created_at: timestamp, importer_id: "SYNTHETIC-IMPORTER",
    product_category: "Synthetic steel", methodology_summary: "Declared multiplication", assumptions_summary: [],
  });
  const filingInput = {
    declaration, filing_id: "FO-" + suffix, created_at: timestamp, reporting_period_start: "2026-01-01",
    reporting_period_end: "2026-03-31", eu_reference_dataset_id: "SYNTHETIC-REFERENCE",
    eu_reference_as_of_date: "2026-03-31", supersedes_record_id: null, superseded_at: null,
  };
  const filing = await accepted("generate-filing", filingInput);
  const otherFiling = await accepted("generate-filing", { ...filingInput, filing_id: "FO-" + suffix + "-OTHER" });
  const authorization = {
    authorization_id: "AUTH-" + suffix, actor_role: "importer", action_type: "sign_off",
    target_entity_id: filing.filing_id, target_entity_type: "FilingOutput", timestamp,
  };
  const signOff = await accepted("governance/authorization", authorization);
  const otherSignOff = await accepted("governance/authorization", {
    ...authorization, authorization_id: authorization.authorization_id + "-OTHER", target_entity_id: otherFiling.filing_id,
  });
  const nonSignOff = await accepted("governance/authorization", {
    ...authorization, authorization_id: authorization.authorization_id + "-REVIEW", action_type: "record_review",
  });
  const systemSignOff = await accepted("governance/authorization", {
    ...authorization, authorization_id: authorization.authorization_id + "-SYSTEM", actor_role: "system",
  });
  const packageInput = {
    filing_output: filing, calculation_run: run, package_id: "AEP-" + suffix, created_at: timestamp,
    decision_log_entries: [human], authorization_records: [signOff], override_justifications: [],
  };
  for (const authorization_records of [[], [nonSignOff], [otherSignOff], [systemSignOff]]) {
    await rejected("generate-audit-package", { ...packageInput, authorization_records });
  }
  const audit = await accepted("generate-audit-package", packageInput);
  await rejected("export", { filing_output: otherFiling, audit_package: audit });
  const storedFiling = await accepted("filing/" + filing.filing_id);
  const storedAudit = await accepted("audit-package/" + audit.package_id);
  assert.equal(storedFiling.integrity_hash, computeHash(storedFiling, "integrity_hash"));
  assert.equal(storedAudit.integrity_hash, computeHash(storedAudit, "integrity_hash"));
  await accepted("export", { filing_output: storedFiling, audit_package: storedAudit });
  const damagedId = storedAudit.package_id + "-DAMAGED";
  const damaged = { ...storedAudit, package_id: damagedId, integrity_hash: "damaged" };
  assert.equal((await admin.from("audit_evidence_packages").insert({
    package_id: damagedId, payload_json_text: JSON.stringify(damaged),
  })).error, null);
  await rejected("export", { filing_output: storedFiling, audit_package: damaged });
  const mismatchedId = storedAudit.package_id + "-OTHER-FILING";
  const mismatched = { ...storedAudit, package_id: mismatchedId, filing_output_id: otherFiling.filing_id };
  const mismatchedHash = computeHash(mismatched, "integrity_hash");
  assert.equal((await admin.from("audit_evidence_packages").insert({
    package_id: mismatchedId, payload_json_text: JSON.stringify({ ...mismatched, integrity_hash: mismatchedHash }),
  })).error, null);
  await rejected("export", {
    filing_output: storedFiling,
    audit_package: { ...mismatched, integrity_hash: mismatchedHash },
  });

  assert.throws(() => sql("begin; update public.filing_outputs set created_at_text = null; rollback;"), /append-only/);
  assert.throws(() => sql("begin; delete from public.filing_outputs; rollback;"), /append-only/);
  const rejectedId = "EDR-" + suffix + "-LOG";
  const logId = "DLE-edr-" + rejectedId;
  const before = counts();
  const invalidLog = await admin.rpc("lexcarb_append_logged", {
    p_operations: [{
      stream: "emissions_data_records",
      row: { record_id: rejectedId, payload_json_text: JSON.stringify({ ...edr, record_id: rejectedId }) },
      log: { log_id: logId, payload_json_text: JSON.stringify({
        ...system, log_id: logId, entity_reference_id: rejectedId, actor_role: "importer",
      }) },
    }],
  });
  assert.equal(invalidLog.error?.code, "22023");
  assert.equal(counts(), before);
  pdfReproducibility(storedFiling, storedAudit);
});
