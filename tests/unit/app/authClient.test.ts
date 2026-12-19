import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const supabaseState = vi.hoisted(() => ({
  onAuthStateChange: vi.fn<(callback: (event: string, session: { access_token?: string; expires_at?: number } | null) => void) => unknown>(),
  getSession: vi.fn<() => Promise<{ data: { session: { access_token?: string; expires_at?: number } | null }; error: unknown }>>(),
  signOut: vi.fn<() => Promise<{ error: unknown }>>(),
  authStateChangeCallback: null as null | ((event: string, session: { access_token?: string; expires_at?: number } | null) => void),
}));

const createClientMock = vi.hoisted(() => vi.fn(() => ({
  auth: {
    onAuthStateChange: supabaseState.onAuthStateChange,
    getSession: supabaseState.getSession,
    signOut: supabaseState.signOut,
  },
})));

vi.mock("@supabase/supabase-js", () => ({
  createClient: createClientMock,
}));

function jwtWithExp(expSeconds: number): string {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ exp: expSeconds })}.sig`;
}

function setAuthEnv(url = "https://example.supabase.co", key = "anon-key"): void {
  const env = import.meta.env as Record<string, unknown>;
  env["VITE_SUPABASE_URL"] = url;
  env["VITE_SUPABASE_ANON_KEY"] = key;
  delete env["VITE_SUPABASE_PUBLISHABLE_KEY"];
}

function clearAuthEnv(): void {
  const env = import.meta.env as Record<string, unknown>;
  delete env["VITE_SUPABASE_URL"];
  delete env["VITE_SUPABASE_ANON_KEY"];
  delete env["VITE_SUPABASE_PUBLISHABLE_KEY"];
}

beforeEach(() => {
  vi.resetModules();
  createClientMock.mockClear();

  supabaseState.authStateChangeCallback = null;
  supabaseState.signOut.mockReset();
  supabaseState.signOut.mockResolvedValue({ error: null });

  supabaseState.getSession.mockReset();
  supabaseState.getSession.mockResolvedValue({ data: { session: null }, error: null });

  supabaseState.onAuthStateChange.mockReset();
  supabaseState.onAuthStateChange.mockImplementation((callback) => {
    supabaseState.authStateChangeCallback = callback;
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
});

afterEach(() => {
  clearAuthEnv();
});

describe("auth client token handling", () => {
  it("returns null client and null token when frontend auth env is absent", async () => {
    clearAuthEnv();

    const authClient = await import("../../../src/app/auth/client.ts");

    expect(authClient.getSupabaseAuthClient()).toBeNull();
    await expect(authClient.getAccessTokenForApi()).resolves.toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("does not treat expired cached token as authoritative and falls back to getSession", async () => {
    setAuthEnv();

    const nowSeconds = Math.floor(Date.now() / 1000);
    const expired = jwtWithExp(nowSeconds - 120);
    const fresh = jwtWithExp(nowSeconds + 1200);

    supabaseState.getSession.mockResolvedValue({
      data: { session: { access_token: fresh, expires_at: nowSeconds + 1200 } },
      error: null,
    });

    const authClient = await import("../../../src/app/auth/client.ts");
    const client = authClient.getSupabaseAuthClient();

    expect(client).not.toBeNull();
    expect(supabaseState.authStateChangeCallback).not.toBeNull();

    supabaseState.authStateChangeCallback?.("TOKEN_REFRESHED", {
      access_token: expired,
      expires_at: nowSeconds - 120,
    });

    await expect(authClient.getAccessTokenForApi()).resolves.toBe(fresh);
    expect(supabaseState.getSession).toHaveBeenCalledTimes(1);
  });

  it("gracefully returns null token when session is absent", async () => {
    setAuthEnv();
    supabaseState.getSession.mockResolvedValue({ data: { session: null }, error: null });

    const authClient = await import("../../../src/app/auth/client.ts");

    await expect(authClient.getAccessTokenForApi()).resolves.toBeNull();
    expect(supabaseState.getSession).toHaveBeenCalledTimes(1);
  });

  it("uses cached token when it is still valid", async () => {
    setAuthEnv();

    const nowSeconds = Math.floor(Date.now() / 1000);
    const fresh = jwtWithExp(nowSeconds + 900);

    const authClient = await import("../../../src/app/auth/client.ts");
    authClient.getSupabaseAuthClient();

    supabaseState.authStateChangeCallback?.("SIGNED_IN", {
      access_token: fresh,
      expires_at: nowSeconds + 900,
    });

    await expect(authClient.getAccessTokenForApi()).resolves.toBe(fresh);
    expect(supabaseState.getSession).not.toHaveBeenCalled();
  });

  it("keeps client initialization non-fatal when auth subscription setup throws", async () => {
    setAuthEnv();

    supabaseState.onAuthStateChange.mockImplementation(() => {
      throw new Error("subscription failure");
    });

    const authClient = await import("../../../src/app/auth/client.ts");

    expect(() => authClient.getSupabaseAuthClient()).not.toThrow();
    expect(authClient.getSupabaseAuthClient()).not.toBeNull();
  });

  it("clearAuthSessionState clears token state and signs out when client exists", async () => {
    setAuthEnv();

    const nowSeconds = Math.floor(Date.now() / 1000);
    const fresh = jwtWithExp(nowSeconds + 900);

    const authClient = await import("../../../src/app/auth/client.ts");
    authClient.getSupabaseAuthClient();
    supabaseState.authStateChangeCallback?.("SIGNED_IN", {
      access_token: fresh,
      expires_at: nowSeconds + 900,
    });

    await expect(authClient.getAccessTokenForApi()).resolves.toBe(fresh);
    await authClient.clearAuthSessionState();
    expect(supabaseState.signOut).toHaveBeenCalledTimes(1);
    expect(supabaseState.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("handles a 401 by revoking only the current session", async () => {
    setAuthEnv();
    const authClient = await import("../../../src/app/auth/client.ts");
    await authClient.handleUnauthenticatedApiError();
    expect(supabaseState.signOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
  });

  it("clearAuthSessionState remains non-fatal when signOut throws", async () => {
    setAuthEnv();
    supabaseState.signOut.mockRejectedValue(new Error("signout failure"));

    const authClient = await import("../../../src/app/auth/client.ts");
    authClient.getSupabaseAuthClient();

    await expect(authClient.clearAuthSessionState()).resolves.toBeUndefined();
  });
});
