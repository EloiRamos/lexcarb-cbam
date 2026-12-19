import { createAuthEventRecord, isValidAuthEventType } from "../../api/authAudit.js";
import type { AuthEventRecord, AuthEventType, AuthEventSource } from "../../api/authAudit.js";
import { getAccessTokenForApi } from "./client.js";

export type { AuthEventRecord, AuthEventType, AuthEventSource };
export { isValidAuthEventType, createAuthEventRecord };

interface AuthEventFields {
  event_type: AuthEventType;
  user_id?: string | null;
  route?: string | null;
  status_code?: number | null;
  source: AuthEventSource;
  request_id?: string;
  error_code?: string | null;
}

type AuthEventOutcome = "accepted" | "refused" | "failed" | "timed_out";

// Never rejects. With a limit, it also settles within that time and reports an event the API did not accept.
export async function emitAuthEvent(fields: AuthEventFields, limitMs?: number): Promise<void> {
  if (limitMs === undefined) {
    await postAuthEvent(fields);
    return;
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<AuthEventOutcome>((resolve) => {
    timer = setTimeout(() => {
      resolve("timed_out");
      controller.abort();
    }, limitMs);
  });
  const outcome = await Promise.race([postAuthEvent(fields, controller.signal), limit]);
  clearTimeout(timer);
  if (outcome !== "accepted") {
    console.warn("Auth audit event not confirmed: " + outcome);
  }
}

async function postAuthEvent(fields: AuthEventFields, signal?: AbortSignal): Promise<AuthEventOutcome> {
  try {
    if (!isValidAuthEventType(fields.event_type)) {
      return "failed";
    }
    const record = createAuthEventRecord(fields);
    const accessToken = await getAccessTokenForApi();
    if (signal?.aborted) {
      return "timed_out";
    }
    const res = await fetch("/api/auth-audit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(record),
      ...(signal ? { signal } : {}),
    });
    return res.status === 202 ? "accepted" : "refused";
  } catch {
    // Frontend auth event emission failure must not affect UI behavior.
    return "failed";
  }
}
