// Auth event IDs are operational telemetry IDs and intentionally do not use src/traceability.

export type AuthEventType =
  | "SIGN_IN_SUCCESS"
  | "SIGN_OUT"
  | "UNAUTHENTICATED_API_REQUEST"
  | "AUTH_ERROR";

export type AuthEventSource = "frontend" | "backend";

const ALLOWED_EVENT_TYPES: readonly AuthEventType[] = [
  "SIGN_IN_SUCCESS",
  "SIGN_OUT",
  "UNAUTHENTICATED_API_REQUEST",
  "AUTH_ERROR",
];

export interface AuthEventRecord {
  readonly auth_event_id: string;
  readonly event_type: AuthEventType;
  readonly user_id: string | null;
  readonly email_hash: null;
  readonly route: string | null;
  readonly status_code: number | null;
  readonly timestamp: string;
  readonly source: AuthEventSource;
  readonly request_id: string;
  readonly error_code: string | null;
}

export function isValidAuthEventType(value: string): value is AuthEventType {
  return (ALLOWED_EVENT_TYPES as readonly string[]).includes(value);
}

export function assertValidAuthEventType(value: string): asserts value is AuthEventType {
  if (!isValidAuthEventType(value)) {
    throw new Error(`Rejected auth event type: ${value}`);
  }
}

export function createAuthEventRecord(fields: {
  event_type: AuthEventType;
  user_id?: string | null;
  route?: string | null;
  status_code?: number | null;
  source: AuthEventSource;
  request_id?: string;
  error_code?: string | null;
}): AuthEventRecord {
  assertValidAuthEventType(fields.event_type);

  return {
    auth_event_id: crypto.randomUUID(),
    event_type: fields.event_type,
    user_id: fields.user_id ?? null,
    email_hash: null,
    route: stripRouteToPath(fields.route),
    status_code: fields.status_code ?? null,
    timestamp: new Date().toISOString(),
    source: fields.source,
    request_id: fields.request_id ?? "REQ-UNSPECIFIED",
    error_code: fields.error_code ?? null,
  };
}

function stripRouteToPath(route: string | null | undefined): string | null {
  if (!route) {
    return null;
  }
  try {
    const url = new URL(route, "http://localhost");
    return url.pathname;
  } catch {
    const idx = route.indexOf("?");
    return idx >= 0 ? route.substring(0, idx) : route;
  }
}
