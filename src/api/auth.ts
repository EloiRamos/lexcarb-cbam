import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";
import { createAuthEventRecord } from "./authAudit.js";
import { writeAuthEvent } from "./authEventWriter.js";

const UNAUTHENTICATED_BODY = JSON.stringify({
  error: {
    code: "UNAUTHENTICATED",
    message: "Authentication required",
    request_id: "REQ-UNSPECIFIED",
  },
});

const SESSION_LOOKUP_TIMEOUT_MS = 5_000;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

const REQUIRED_ENV = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "AUTH_REQUIRED",
  "CORS_ALLOWED_ORIGIN",
  "AUTHORIZED_SUBJECT_ID",
] as const;

export function validateRequiredEnv(): { valid: true } | { valid: false; missing: string[] } {
  const missing: string[] = REQUIRED_ENV.filter((key) => !process.env[key]?.trim());
  const subject = process.env["AUTHORIZED_SUBJECT_ID"];
  if (subject?.trim() && !UUID.test(subject)) missing.push("AUTHORIZED_SUBJECT_ID");
  const required = process.env["AUTH_REQUIRED"];
  if (required?.trim() && required !== "true") missing.push("AUTH_REQUIRED");
  return missing.length ? { valid: false, missing } : { valid: true };
}

function extractBearerToken(req: IncomingMessage): string | null {
  const header = req.headers["authorization"];
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(value.trim());
  if (!match) {
    return null;
  }

  const token = match[1]?.trim();
  return token && token.length > 0 ? token : null;
}

function writeUnauthenticated(res: ServerResponse): void {
  res.writeHead(401, { "Content-Type": "application/json" });
  res.end(UNAUTHENTICATED_BODY);
}

function buildAuthClient() {
  const url = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function verifyAccessToken(accessToken: string): Promise<boolean> {
  const client = buildAuthClient();
  const subject = process.env["AUTHORIZED_SUBJECT_ID"];
  const projectUrl = process.env["SUPABASE_URL"];
  if (!client || !subject || !UUID.test(subject) || !projectUrl) return false;

  const verified = await client.auth.getClaims(accessToken);
  const claims = verified.data?.claims;
  if (verified.error || !claims) return false;

  const issuer = new URL("/auth/v1", projectUrl).href;
  const aud = claims.aud;
  const audienceMatches = Array.isArray(aud) ? aud.includes("authenticated") : aud === "authenticated";
  const sessionId = claims.session_id;
  if (claims.iss !== issuer || !audienceMatches || claims.sub !== subject ||
      !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000 ||
      typeof sessionId !== "string" || !UUID.test(sessionId)) return false;

  if (sessionId === "00000000-0000-0000-0000-000000000000") return false;

  const userResult = await client.auth.getUser(accessToken);
  const user = userResult.data.user;
  if (userResult.error || user?.id !== subject || user.is_anonymous) return false;
  if (user.banned_until != null) {
    const bannedUntil = Date.parse(user.banned_until);
    if (!Number.isFinite(bannedUntil) || bannedUntil > Date.now()) return false;
  }

  const membership = await client.rpc("lexcarb_session_is_live", {
    p_session_id: sessionId,
    p_user_id: subject,
  }).abortSignal(AbortSignal.timeout(SESSION_LOOKUP_TIMEOUT_MS));
  return !membership.error && membership.data === true;
}

export function isPublicHealthRoute(method: string, url: string): boolean {
  return method === "GET" && url === "/api/health";
}

export function isApiPath(url: string): boolean {
  return url.startsWith("/api/");
}

function resolveRequestId(req: IncomingMessage): string {
  const raw = req.headers?.["x-request-id"];
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw;
  }
  if (Array.isArray(raw)) {
    const first = raw.find((value) => value.trim().length > 0);
    if (first) return first;
  }
  return "REQ-UNSPECIFIED";
}

export async function enforceApiAuth(req: IncomingMessage, res: ServerResponse, method: string, url: string): Promise<boolean> {
  if (!isApiPath(url)) {
    return true;
  }
  if (isPublicHealthRoute(method, url)) {
    return true;
  }

  const requestId = resolveRequestId(req);
  const accessToken = extractBearerToken(req);
  if (!accessToken) {
    writeUnauthenticated(res);
    await writeAuthEvent(createAuthEventRecord({
      event_type: "UNAUTHENTICATED_API_REQUEST",
      route: url,
      status_code: 401,
      source: "backend",
      request_id: requestId,
    }));
    return false;
  }

  try {
    const verified = await verifyAccessToken(accessToken);
    if (!verified) {
      writeUnauthenticated(res);
      await writeAuthEvent(createAuthEventRecord({
        event_type: "UNAUTHENTICATED_API_REQUEST",
        route: url,
        status_code: 401,
        source: "backend",
        request_id: requestId,
      }));
      return false;
    }

    return true;
  } catch {
    writeUnauthenticated(res);
    await writeAuthEvent(createAuthEventRecord({
      event_type: "AUTH_ERROR",
      route: url,
      status_code: 401,
      source: "backend",
      request_id: requestId,
      error_code: "TOKEN_VERIFICATION_FAILURE",
    }));
    return false;
  }
}
