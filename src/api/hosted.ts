import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { validateRequiredEnv } from "./auth.js";
import { readHostedBody } from "./hostedAuth.js";
import { initializeDemoRuntime } from "./routes.js";
import { handleRequestAsync } from "./server.js";

const reads = new Set([
  "/api/health", "/api/edr", "/api/calculation", "/api/declaration", "/api/filing", "/api/audit-package",
  "/api/export/zip", "/api/demo-workspace-state", "/api/decision_log_entries",
  "/api/authorization_records", "/api/override_justification_records",
]);
const entityPath = /^\/api\/(?:edr|calculation|declaration|filing|audit-package)\/[^/?#\\\s]+$/;

export function isHostedRouteAllowed(method: string, path: string): boolean {
  if (method === "GET") return reads.has(path) || entityPath.test(path);
  return method === "POST" && (path === "/api/export" || path === "/api/auth-audit");
}

const DENIAL_AUDIT_LIMIT_MS = 3_000;

let ready: Promise<void> | undefined;

export async function handleHostedRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  const method = req.method ?? "";
  const path = (req.url ?? "").split("?")[0] ?? "";
  if (!isHostedRouteAllowed(method, path)) {
    req.resume();
    error(req, res, 405, "METHOD_NOT_ALLOWED", "Method not allowed");
    return;
  }

  try {
    const limit = path === "/api/auth-audit" ? 2 * 1024 : 256 * 1024;
    const body = await readHostedBody(req, limit);
    if (!body) {
      error(req, res, 413, "INVALID_REQUEST_BODY", "Request body is too large");
      return;
    }
    if (path !== "/api/health") {
      if (!validateRequiredEnv().valid) {
        error(req, res, 503, "STORAGE_ERROR", "Demo service is temporarily unavailable");
        return;
      }
      ready ??= initializeDemoRuntime();
      await ready;
    }
    const request = Object.assign(Readable.from(body.length ? [body] : []), {
      method,
      url: req.url,
      headers: req.headers,
    }) as unknown as IncomingMessage;
    const releaseDenial = holdDenial(res);
    try {
      await handleRequestAsync(request, res);
    } finally {
      releaseDenial();
    }
  } catch {
    if (!res.headersSent) error(req, res, 500, "INTERNAL_ERROR", "Internal server error");
  }
}

// The accepted handler writes the audit event after it ends a 401. A serverless invocation can stop at that point,
// so the end of a 401 waits until the handler settles or the limit passes. The refusal itself is already fixed.
function holdDenial(res: ServerResponse): () => void {
  const end = res.end;
  let send: (() => void) | undefined;
  res.end = ((...args: unknown[]) => {
    if (res.statusCode !== 401) return Reflect.apply(end, res, args) as ServerResponse;
    const timer = setTimeout(() => {
      console.warn("Auth audit write exceeded its limit");
      send?.();
    }, DENIAL_AUDIT_LIMIT_MS);
    send = () => {
      send = undefined;
      clearTimeout(timer);
      Reflect.apply(end, res, args);
    };
    return res;
  }) as typeof res.end;
  return () => send?.();
}

function error(req: IncomingMessage, res: ServerResponse, status: number, code: string, message: string): void {
  const id = req.headers["x-request-id"];
  const requestId = typeof id === "string" && id.trim() ? id : "REQ-UNSPECIFIED";
  res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify({
    error: { code, message, request_id: requestId },
  }));
}
