import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IncomingMessage, ServerResponse } from "node:http";
import { enforceApiAuth } from "../../../src/api/auth.js";

const { getClaims, getUser, rpc, abortSignal } = vi.hoisted(() => ({
  getClaims: vi.fn(),
  getUser: vi.fn(),
  rpc: vi.fn(),
  abortSignal: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getClaims, getUser }, rpc }),
}));
vi.mock("../../../src/api/authEventWriter.js", () => ({ writeAuthEvent: vi.fn() }));

const url = "http://127.0.0.1:55421";
const subject = "10000000-0000-4000-8000-000000000001";
const session = "20000000-0000-4000-8000-000000000002";
const now = 1_767_225_600;
const claims = {
  iss: url + "/auth/v1",
  aud: "authenticated",
  sub: subject,
  session_id: session,
  exp: now + 60,
};

function request() {
  const writeHead = vi.fn();
  const end = vi.fn();
  const req = { headers: { authorization: "Bearer synthetic-test-token" } } as IncomingMessage;
  const res = { writeHead, end } as unknown as ServerResponse;
  return { writeHead, end, result: enforceApiAuth(req, res, "GET", "/api/edr") };
}

async function expectDenied() {
  const { result, writeHead, end } = request();
  expect(await result).toBe(false);
  expect(writeHead).toHaveBeenCalledWith(401, { "Content-Type": "application/json" });
  expect(JSON.parse(end.mock.calls[0]?.[0]).error.code).toBe("UNAUTHENTICATED");
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(Date, "now").mockReturnValue(now * 1000);
  vi.stubEnv("SUPABASE_URL", url);
  vi.stubEnv("AUTHORIZED_SUBJECT_ID", subject);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-test-key");
  getClaims.mockResolvedValue({ data: { claims }, error: null });
  getUser.mockResolvedValue({ data: { user: { id: subject } }, error: null });
  rpc.mockReturnValue({ abortSignal });
  abortSignal.mockResolvedValue({ data: true, error: null });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("protected API authentication", () => {
  it.each([
    ["issuer", { iss: "http://127.0.0.1:55431/auth/v1" }],
    ["audience", { aud: "anon" }],
    ["subject", { sub: "30000000-0000-4000-8000-000000000003" }],
    ["missing session", { session_id: undefined }],
    ["empty session", { session_id: "" }],
    ["malformed session", { session_id: "bad" }],
    ["zero session", { session_id: "00000000-0000-0000-0000-000000000000" }],
    ["expired claim", { exp: now }],
    ["malformed expiry", { exp: undefined }],
  ])("rejects a verified claim with %s outside the API boundary", async (_, override) => {
    getClaims.mockResolvedValue({ data: { claims: { ...claims, ...override } }, error: null });
    await expectDenied();
    expect(getUser).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["lookup error", { data: { user: { id: subject } }, error: new Error() }],
    ["missing user", { data: { user: null }, error: null }],
    ["different user", { data: { user: { id: "30000000-0000-4000-8000-000000000003" } }, error: null }],
    ["anonymous user", { data: { user: { id: subject, is_anonymous: true } }, error: null }],
    ["active ban", { data: { user: { id: subject, banned_until: "2026-01-02T00:00:00Z" } }, error: null }],
  ])("denies a live user response with %s", async (_, response) => {
    getUser.mockResolvedValue(response);
    await expectDenied();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([false, null, "true"])("denies a membership result of %s", async (data) => {
    abortSignal.mockResolvedValue({ data, error: null });
    await expectDenied();
  });

  it("denies a membership service error even if data is true", async () => {
    abortSignal.mockResolvedValue({ data: true, error: new Error("Unavailable") });
    await expectDenied();
  });

  it("passes an abort signal and denies a membership request that times out", async () => {
    abortSignal.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));
    await expectDenied();
    expect(abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it("uses the verified session and bound subject for each request", async () => {
    expect(await request().result).toBe(true);
    abortSignal.mockResolvedValue({ data: false, error: null });
    await expectDenied();
    expect(getUser).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls).toEqual(Array.from({ length: 2 }, () => [
      "lexcarb_session_is_live", { p_session_id: session, p_user_id: subject },
    ]));
  });
});
