import { createClient, type SupabaseClient } from "@supabase/supabase-js";

interface SupabaseAuthConfig {
  readonly url: string;
  readonly publishableKey: string;
}

let supabaseClient: SupabaseClient | null | undefined;
let cachedAccessToken: string | null = null;
let cachedAccessTokenExpiresAt: number | null = null;
let authTokenSubscriptionInitialized = false;

function readFrontendEnv(): Record<string, unknown> {
  return import.meta.env as unknown as Record<string, unknown>;
}

function resolveAuthConfig(): SupabaseAuthConfig | null {
  const env = readFrontendEnv();
  const url = typeof env["VITE_SUPABASE_URL"] === "string" ? env["VITE_SUPABASE_URL"] : null;
  const publishableKey = typeof env["VITE_SUPABASE_PUBLISHABLE_KEY"] === "string"
    ? env["VITE_SUPABASE_PUBLISHABLE_KEY"]
    : typeof env["VITE_SUPABASE_ANON_KEY"] === "string"
      ? env["VITE_SUPABASE_ANON_KEY"]
      : null;

  if (!url || !publishableKey) {
    return null;
  }

  return { url, publishableKey };
}

export function getSupabaseAuthClient(): SupabaseClient | null {
  if (supabaseClient !== undefined) {
    return supabaseClient;
  }

  const config = resolveAuthConfig();
  if (!config) {
    supabaseClient = null;
    return supabaseClient;
  }

  supabaseClient = createClient(config.url, config.publishableKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
    },
  });

  if (!authTokenSubscriptionInitialized) {
    try {
      authTokenSubscriptionInitialized = true;
      supabaseClient.auth.onAuthStateChange((_event, session) => {
        try {
          cacheSessionToken(session?.access_token ?? null, resolveSessionExpiry(session));
        } catch {
          // Keep auth state transitions non-fatal.
        }
      });
    } catch {
      authTokenSubscriptionInitialized = false;
    }
  }
  return supabaseClient;
}

export async function getAccessTokenForApi(): Promise<string | null> {
  if (isCachedTokenValid()) {
    return cachedAccessToken;
  }

  clearCachedToken();

  const client = getSupabaseAuthClient();
  if (!client) {
    return null;
  }

  let sessionResult: Awaited<ReturnType<typeof client.auth.getSession>>;
  try {
    sessionResult = await client.auth.getSession();
  } catch {
    return null;
  }

  const { data, error } = sessionResult;
  if (error) {
    return null;
  }

  const accessToken = data.session?.access_token ?? null;
  const expiresAt = resolveSessionExpiry(data.session);
  cacheSessionToken(accessToken, expiresAt);
  if (!isCachedTokenValid()) {
    return null;
  }
  return cachedAccessToken;
}

export async function handleUnauthenticatedApiError(): Promise<void> {
  const client = getSupabaseAuthClient();
  if (!client) {
    return;
  }

  clearCachedToken();
  await client.auth.signOut({ scope: "local" });
}

export async function clearAuthSessionState(): Promise<void> {
  clearCachedToken();

  const client = getSupabaseAuthClient();
  if (!client) {
    return;
  }

  try {
    await client.auth.signOut({ scope: "local" });
  } catch {
    // Session clear remains best-effort and non-fatal.
  }
}

function clearCachedToken(): void {
  cachedAccessToken = null;
  cachedAccessTokenExpiresAt = null;
}

function cacheSessionToken(accessToken: string | null, expiresAt: number | null): void {
  if (!accessToken) {
    clearCachedToken();
    return;
  }

  cachedAccessToken = accessToken;
  cachedAccessTokenExpiresAt = expiresAt;
}

function isCachedTokenValid(nowMs = Date.now()): boolean {
  if (!cachedAccessToken) {
    return false;
  }

  if (cachedAccessTokenExpiresAt === null) {
    return false;
  }

  return cachedAccessTokenExpiresAt > nowMs;
}

function resolveSessionExpiry(session: { access_token?: string; expires_at?: number } | null | undefined): number | null {
  if (!session?.access_token) {
    return null;
  }

  if (typeof session.expires_at === "number") {
    return session.expires_at * 1000;
  }

  return decodeJwtExpiry(session.access_token);
}

function decodeJwtExpiry(token: string): number | null {
  const segments = token.split(".");
  const payloadSegment = segments[1];
  if (!payloadSegment) {
    return null;
  }

  const payload = decodeBase64Url(payloadSegment);
  if (!payload) {
    return null;
  }

  try {
    const parsed = JSON.parse(payload) as { exp?: unknown };
    if (typeof parsed.exp !== "number") {
      return null;
    }
    return parsed.exp * 1000;
  } catch {
    return null;
  }
}

function decodeBase64Url(input: string): string | null {
  if (typeof atob !== "function") {
    return null;
  }

  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = base64.length % 4;
    const padded = padLength === 0 ? base64 : base64.padEnd(base64.length + (4 - padLength), "=");
    return atob(padded);
  } catch {
    return null;
  }
}
