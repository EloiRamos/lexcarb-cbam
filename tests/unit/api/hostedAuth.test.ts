import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleHostedAuth } from "../../../src/api/hostedAuth.js";

const upstream = vi.fn<typeof fetch>();
const accepted = new Set(["/token?grant_type=password", "/token?grant_type=refresh_token", "/logout?scope=local"]);
const denied = [
  ["POST", "/logout"], ["POST", "/logout?scope=global"], ["POST", "/logout?scope=others"],
  ["PUT", "/user"], ["GET", "/user"], ["GET", "/reauthenticate"], ["POST", "/recover"],
  ["POST", "/otp"], ["POST", "/magiclink"], ["POST", "/resend"], ["POST", "/verify"],
  ["POST", "/factors"], ["DELETE", "/factors/id"], ["POST", "/factors/recovery-codes"],
  ["POST", "/passkeys/register"], ["POST", "/user/identities/authorize"], ["DELETE", "/user/identities/id"],
  ["DELETE", "/user/oauth/grants"], ["POST", "/signup"], ["GET", "/authorize"], ["GET", "/callback"],
  ["POST", "/sso/saml/acs"], ["POST", "/oauth/token"], ["POST", "/token?grant_type=pkce"],
  ["POST", "/admin/users"], ["POST", "/invite"], ["POST", "/unlisted"], ["OPTIONS", "/token?grant_type=password"],
  ["POST", "/token?grant_type=password&grant_type=refresh_token"], ["POST", "/logout?scope=local&extra=1"],
  ["POST", "/logout?scope=local&scope=local"], ["POST", "/token?grant_type=Password"],
  ["POST", "/%74oken?grant_type=password"], ["POST", "/token?grant_type=%70assword"],
  ["POST", "/logout/?scope=local"],
] as const;

async function gateway(method: string, url: string, body = "{}") {
  const req = Object.assign(Readable.from([Buffer.from(body)]), {
    method,
    url: "/auth/v1" + url,
    headers: {
      "content-type": "application/json",
      "x-supabase-api-version": "2024-01-01",
      "authorization": "Bearer synthetic-user-token",
      "apikey": "invalid-browser-placeholder",
      "x-vercel-forwarded-for": "192.0.2.1",
      "x-forwarded-for": "192.0.2.2",
      "sb-forwarded-for": "192.0.2.3",
    },
  });
  const result = { status: 0 };
  const res = {
    setHeader() {},
    writeHead(status: number) { result.status = status; return res; },
    end() { return res; },
  };
  await handleHostedAuth(req as unknown as IncomingMessage, res as unknown as ServerResponse);
  return result.status;
}

describe("hosted Auth gateway", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://auth.example.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-upstream-key-for-test");
    vi.stubEnv("VERCEL", "1");
    upstream.mockReset().mockImplementation(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", upstream);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it.each(Array.from(accepted))("forwards POST %s with only the allowed headers", async path => {
    expect(await gateway("POST", path)).toBe(204);
    const [url, options] = upstream.mock.calls[0]!;
    expect(String(url)).toBe("https://auth.example.test/auth/v1" + path);
    expect(options?.redirect).toBe("error");
    const headers = new Headers(options?.headers);
    expect(Object.fromEntries(headers)).toEqual({
      "apikey": "synthetic-upstream-key-for-test",
      "content-type": "application/json",
      "x-supabase-api-version": "2024-01-01",
      "sb-forwarded-for": "192.0.2.1",
      ...(path.startsWith("/logout") ? { authorization: "Bearer synthetic-user-token" } : {}),
    });
  });
  it.each(denied)("does not forward %s %s", async (method, path) => {
    expect(await gateway(method, path)).toBe(405);
    expect(upstream).not.toHaveBeenCalled();
  });
  it("enforces the cap on streamed bodies", async () => {
    expect(await gateway("POST", "/token?grant_type=password", "x".repeat(8193))).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });
  it("returns 503 when the upstream fails", async () => {
    upstream.mockRejectedValue(new Error("synthetic network failure"));
    expect(await gateway("POST", "/token?grant_type=password")).toBe(503);
  });
});
