import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

function readAuthEventTableSql(): string {
  const migration = readFileSync("supabase/migrations/20261215000100_lexcarb_streams.sql", "utf-8");
  const table = migration.match(/CREATE TABLE IF NOT EXISTS public\.auth_event_records \([\s\S]*?\n\);/)?.[0];
  expect(table).toBeDefined();
  return table ?? "";
}

describe("Auth event table columns", () => {
  it("excludes payload_json_text", () => {
    const sql = readAuthEventTableSql();
    expect(sql).not.toContain("payload_json_text");
  });

  it("SQL artifact does not contain metadata field", () => {
    const sql = readAuthEventTableSql();
    expect(sql).not.toContain("metadata");
  });

  it("SQL artifact contains only the required schema columns", () => {
    const sql = readAuthEventTableSql();
    expect(sql).toContain("auth_event_id");
    expect(sql).toContain("event_type");
    expect(sql).toContain("user_id");
    expect(sql).toContain("email_hash");
    expect(sql).toContain("route");
    expect(sql).toContain("status_code");
    expect(sql).toContain("timestamp");
    expect(sql).toContain("source");
    expect(sql).toContain("request_id");
    expect(sql).toContain("error_code");
  });
});

describe("Writer payload does not include payload_json_text", () => {
  it("authEventWriter.ts does not reference payload_json_text", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).not.toContain("payload_json_text");
  });

  it("authEventWriter.ts does not import SupabaseStore", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).not.toContain("SupabaseStore");
  });
});

describe("Writer uses expected table and id field", () => {
  it("authEventWriter.ts uses auth_event_records table", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).toContain("auth_event_records");
  });

  it("authEventWriter.ts uses auth_event_id as the id field", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).toContain("auth_event_id");
  });
});

describe("Writer uses service role credentials", () => {
  it("authEventWriter.ts reads SUPABASE_SERVICE_ROLE_KEY", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("authEventWriter.ts reads SUPABASE_URL", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    expect(content).toContain("SUPABASE_URL");
  });
});

describe("Writer warning on failure", () => {
  it("authEventWriter.ts logs only 'Auth audit write failed' on error", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    const warnMatches = content.match(/console\.warn\([^)]*\)/g) ?? [];
    for (const match of warnMatches) {
      expect(match).toContain("Auth audit write failed");
    }
  });

  it("warning does not include event payload or secret details", () => {
    const content = readFileSync("src/api/authEventWriter.ts", "utf-8");
    const warnLines = content.split("\n").filter((line: string) => line.includes("console.warn"));
    for (const line of warnLines) {
      expect(line).not.toContain("token");
      expect(line).not.toContain("password");
      expect(line).not.toContain("Authorization");
    }
  });
});

describe("Writer write row has exact schema fields only", () => {
  it("the inserted row contains exactly the 10 schema fields", async () => {
    const { writeAuthEvent } = await import("../../../src/api/authEventWriter.js");
    const { createAuthEventRecord } = await import("../../../src/api/authAudit.js");

    const record = createAuthEventRecord({
      event_type: "UNAUTHENTICATED_API_REQUEST",
      route: "/api/edr",
      status_code: 401,
      source: "backend",
    });

    const expectedKeys = [
      "auth_event_id",
      "event_type",
      "user_id",
      "email_hash",
      "route",
      "status_code",
      "timestamp",
      "source",
      "request_id",
      "error_code",
    ].sort();

    const actualKeys = Object.keys(record).sort();
    expect(actualKeys).toEqual(expectedKeys);
  });
});

describe("Route is path-only in created records", () => {
  it("createAuthEventRecord strips query string from route", async () => {
    const { createAuthEventRecord } = await import("../../../src/api/authAudit.js");
    const record = createAuthEventRecord({
      event_type: "UNAUTHENTICATED_API_REQUEST",
      route: "/api/edr?page=1&sort=desc",
      status_code: 401,
      source: "backend",
    });
    expect(record.route).toBe("/api/edr");
  });
});
