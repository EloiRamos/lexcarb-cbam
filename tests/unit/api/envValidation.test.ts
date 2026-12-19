import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { validateRequiredEnv } from "../../../src/api/auth.js";

const savedEnv: Record<string, string | undefined> = {};

const REQUIRED_VARS = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "AUTH_REQUIRED",
  "CORS_ALLOWED_ORIGIN",
  "AUTHORIZED_SUBJECT_ID",
] as const;

describe("Backend env validation", () => {
  beforeEach(() => {
    for (const name of REQUIRED_VARS) {
      savedEnv[name] = process.env[name];
    }
  });

  afterEach(() => {
    for (const name of REQUIRED_VARS) {
      if (savedEnv[name] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = savedEnv[name];
      }
    }
  });

  it("returns valid when all required env vars are present", () => {
    for (const name of REQUIRED_VARS) {
      process.env[name] = "test-value";
    }
    process.env["AUTH_REQUIRED"] = "true";
    process.env["AUTHORIZED_SUBJECT_ID"] = "00000000-0000-4000-8000-000000000001";
    const result = validateRequiredEnv();
    expect(result).toEqual({ valid: true });
  });

  it("returns invalid with missing var names when vars are absent", () => {
    for (const name of REQUIRED_VARS) {
      delete process.env[name];
    }
    const result = validateRequiredEnv();
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.missing).toEqual([
        "SUPABASE_URL",
        "SUPABASE_SERVICE_ROLE_KEY",
        "AUTH_REQUIRED",
        "CORS_ALLOWED_ORIGIN",
        "AUTHORIZED_SUBJECT_ID",
      ]);
    }
  });

  it("lists only the missing variable names", () => {
    for (const name of REQUIRED_VARS) {
      delete process.env[name];
    }
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["AUTH_REQUIRED"] = "true";

    const result = validateRequiredEnv();
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.missing).toEqual([
        "SUPABASE_SERVICE_ROLE_KEY",
        "CORS_ALLOWED_ORIGIN",
        "AUTHORIZED_SUBJECT_ID",
      ]);
    }
  });

  it("fails fast on first validation call without hidden defaults", () => {
    for (const name of REQUIRED_VARS) {
      delete process.env[name];
    }
    const result = validateRequiredEnv();
    expect(result.valid).toBe(false);
  });

  it("does not accept VITE_ prefixed vars as backend substitutes", () => {
    for (const name of REQUIRED_VARS) {
      delete process.env[name];
    }
    process.env["VITE_SUPABASE_URL"] = "https://example.supabase.co";
    process.env["VITE_SUPABASE_ANON_KEY"] = "anon-key";

    const result = validateRequiredEnv();
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.missing).toContain("SUPABASE_URL");
      expect(result.missing).toContain("SUPABASE_SERVICE_ROLE_KEY");
    }
  });

  it("never includes secret values in missing list", () => {
    for (const name of REQUIRED_VARS) {
      delete process.env[name];
    }
    const result = validateRequiredEnv();
    expect(result.valid).toBe(false);
    if (!result.valid) {
      for (const name of result.missing) {
        expect(typeof name).toBe("string");
        expect(name.length).toBeGreaterThan(0);
      }
    }
  });
});
