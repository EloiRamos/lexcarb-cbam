import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteHandler } from "./types.js";
import { enforceApiAuth, isPublicHealthRoute } from "./auth.js";
import { isValidAuthEventType } from "./authAudit.js";
import { writeAuthEvent } from "./authEventWriter.js";
import { createAuthEventRecord } from "./authAudit.js";
import {
  handleBatchEdr,
  handleCreateEdr,
  handleGetAllEdrs,
  handleGetEdrById,
  handleCalculate,
  handleGetAllCalculations,
  handleGetCalculationById,
  handleDeclaration,
  handleGetAllDeclarations,
  handleGetDeclarationById,
  handleGenerateFiling,
  handleGetAllFilings,
  handleGetFilingById,
  handleGenerateAuditPackage,
  handleGetAllAuditPackages,
  handleGetAuditPackageById,
  handleExport,
  handleExportZip,
  handleFullPipeline,
  handleDemoLoadAtomic,
  handleGetDemoWorkspaceState,
  handleDemoResetRuntime,
  handleRecordDecision,
  handleRecordAuthorization,
  handleRecordOverride,
  handleGetAllDecisions,
  handleGetAllAuthorizations,
  handleGetAllOverrides,
} from "./routes.js";

interface RouteDefinition {
  method: string;
  pattern: RegExp;
  handler: RouteHandler;
}

type ErrorCode =
  | "UNAUTHENTICATED"
  | "INVALID_JSON"
  | "INVALID_REQUEST_BODY"
  | "METHOD_NOT_ALLOWED"
  | "ROUTE_NOT_FOUND"
  | "STORAGE_ERROR"
  | "INTERNAL_ERROR";

function statusForErrorCode(code: ErrorCode): number {
  switch (code) {
    case "UNAUTHENTICATED":
      return 401;
    case "INVALID_JSON":
    case "INVALID_REQUEST_BODY":
      return 400;
    case "METHOD_NOT_ALLOWED":
      return 405;
    case "ROUTE_NOT_FOUND":
      return 404;
    case "STORAGE_ERROR":
    case "INTERNAL_ERROR":
      return 500;
  }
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

function writeError(
  req: IncomingMessage,
  res: ServerResponse,
  code: ErrorCode,
  message: string,
): void {
  const status = statusForErrorCode(code);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({
    error: {
      code,
      message,
      request_id: resolveRequestId(req),
    },
  }));
}

export function isAllowedOrigin(origin: string): boolean {
  if (origin === "*") return false;
  const configured = process.env["CORS_ALLOWED_ORIGIN"];
  if (!configured) return false;
  const allowed = configured
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  return allowed.includes(origin);
}

function applyCorsHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;
  if (!origin) {
    return;
  }
  if (isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
}

async function handleAuthAuditEvent(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const body = await readBodyText(req);
    const parsed = JSON.parse(body) as Record<string, unknown>;
    const eventType = typeof parsed["event_type"] === "string" ? parsed["event_type"] as string : "";
    if (!isValidAuthEventType(eventType)) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { code: "INVALID_REQUEST_BODY", message: "Invalid auth event type", request_id: resolveRequestId(req) } }));
      return;
    }
    await writeAuthEvent(createAuthEventRecord({
      event_type: eventType as import("./authAudit.js").AuthEventType,
      user_id: null,
      route: typeof parsed["route"] === "string" ? parsed["route"] : null,
      status_code: typeof parsed["status_code"] === "number" ? parsed["status_code"] : null,
      source: "frontend",
      request_id: typeof parsed["request_id"] === "string" ? parsed["request_id"] : "REQ-UNSPECIFIED",
      error_code: typeof parsed["error_code"] === "string" ? parsed["error_code"] : null,
    }));
    res.writeHead(202, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ accepted: true }));
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { code: "INVALID_JSON", message: "Invalid JSON", request_id: resolveRequestId(req) } }));
  }
}

function readBodyText(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

const routes: RouteDefinition[] = [
  {
    method: "GET",
    pattern: /^\/api\/health$/,
    handler: async (_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "lexcarb-api" }));
    },
  },
  { method: "POST", pattern: /^\/api\/edr\/batch$/, handler: handleBatchEdr },
  { method: "POST", pattern: /^\/api\/edr$/, handler: handleCreateEdr },
  { method: "GET", pattern: /^\/api\/edr$/, handler: handleGetAllEdrs },
  { method: "GET", pattern: /^\/api\/edr\//, handler: handleGetEdrById },

  { method: "POST", pattern: /^\/api\/calculation$/, handler: handleCalculate },
  { method: "GET", pattern: /^\/api\/calculation$/, handler: handleGetAllCalculations },
  { method: "GET", pattern: /^\/api\/calculation\//, handler: handleGetCalculationById },

  { method: "POST", pattern: /^\/api\/declaration$/, handler: handleDeclaration },
  { method: "GET", pattern: /^\/api\/declaration$/, handler: handleGetAllDeclarations },
  { method: "GET", pattern: /^\/api\/declaration\//, handler: handleGetDeclarationById },

  { method: "POST", pattern: /^\/api\/generate-filing$/, handler: handleGenerateFiling },
  { method: "GET", pattern: /^\/api\/filing$/, handler: handleGetAllFilings },
  { method: "GET", pattern: /^\/api\/filing\//, handler: handleGetFilingById },

  { method: "POST", pattern: /^\/api\/generate-audit-package$/, handler: handleGenerateAuditPackage },
  { method: "GET", pattern: /^\/api\/audit-package$/, handler: handleGetAllAuditPackages },
  { method: "GET", pattern: /^\/api\/audit-package\//, handler: handleGetAuditPackageById },

  { method: "POST", pattern: /^\/api\/export$/, handler: handleExport },
  { method: "GET", pattern: /^\/api\/export\/zip$/, handler: handleExportZip },
  { method: "POST", pattern: /^\/api\/full-pipeline$/, handler: handleFullPipeline },
  { method: "POST", pattern: /^\/api\/demo-load-atomic$/, handler: handleDemoLoadAtomic },
  { method: "GET", pattern: /^\/api\/demo-workspace-state$/, handler: handleGetDemoWorkspaceState },
  { method: "POST", pattern: /^\/api\/demo-reset-runtime$/, handler: handleDemoResetRuntime },

  { method: "POST", pattern: /^\/api\/governance\/decision$/, handler: handleRecordDecision },
  { method: "POST", pattern: /^\/api\/governance\/authorization$/, handler: handleRecordAuthorization },
  { method: "POST", pattern: /^\/api\/governance\/override$/, handler: handleRecordOverride },

  { method: "GET", pattern: /^\/api\/decision_log_entries$/, handler: handleGetAllDecisions },
  { method: "GET", pattern: /^\/api\/authorization_records$/, handler: handleGetAllAuthorizations },
  { method: "GET", pattern: /^\/api\/override_justification_records$/, handler: handleGetAllOverrides },
  { method: "POST", pattern: /^\/api\/auth-audit$/, handler: handleAuthAuditEvent },
];

export function matchRoute(method: string, url: string): RouteHandler | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.pattern.test(url)) {
      return route.handler;
    }
  }
  return null;
}

function pathExists(url: string): boolean {
  return routes.some((route) => route.pattern.test(url));
}

export function handleRequest(req: IncomingMessage, res: ServerResponse): void {
  void handleRequestAsync(req, res);
}

export async function handleRequestAsync(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = req.method ?? "GET";
  const rawUrl = req.url ?? "/";
  const url = rawUrl.split("?")[0]!;
  applyCorsHeaders(req, res);

  if (method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (isPublicHealthRoute(method, url)) {
    const handler = matchRoute(method, url);
    if (handler) {
      await handler(req, res);
      return;
    }
  }

  const authAllowed = await enforceApiAuth(req, res, method, url);
  if (!authAllowed) {
    return;
  }

  const handler = matchRoute(method, url);
  if (handler) {
    await handler(req, res).catch(() => {
      writeError(req, res, "INTERNAL_ERROR", "Internal server error");
    });
  } else {
    if (pathExists(url)) {
      writeError(req, res, "METHOD_NOT_ALLOWED", "Method not allowed");
      return;
    }
    writeError(req, res, "ROUTE_NOT_FOUND", "Route not found");
  }
}
