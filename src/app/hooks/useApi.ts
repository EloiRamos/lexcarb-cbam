import { useMemo } from "react";
import { getAccessTokenForApi, handleUnauthenticatedApiError } from "../auth/client.js";
import type { DemoWorkspaceStateResponse } from "../../api/types.js";

export function resolveApiBase(
  env: { VITE_API_BASE_URL?: string; PROD?: boolean } = import.meta.env,
): string {
  const envUrl = env.VITE_API_BASE_URL;
  if (envUrl) {
    const base = envUrl.replace(/\/+$/, "");
    if (base.endsWith("/api")) {
      return base;
    }
    return `${base}/api`;
  }
  if (env.PROD) {
    throw new Error("[LexCarb] VITE_API_BASE_URL is required in production.");
  }
  return "/api";
}

const API_BASE = resolveApiBase();

type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "INVALID_JSON"
  | "INVALID_REQUEST_BODY"
  | "METHOD_NOT_ALLOWED"
  | "ROUTE_NOT_FOUND"
  | "DUPLICATE_RECORD_ID"
  | "STORAGE_ERROR"
  | "INTERNAL_ERROR";

type ApiErrorEnvelope = {
  error?: {
    code?: unknown;
    message?: unknown;
    request_id?: unknown;
  };
};

interface ApiRequestOptions {
  readonly accessToken?: string | null;
  readonly onUnauthenticated?: () => Promise<void> | void;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly requestId: string;

  constructor(status: number, code: ApiErrorCode, message: string, requestId = "REQ-UNSPECIFIED") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

async function parseApiError(res: Response): Promise<ApiClientError> {
  const fallbackMessage = `HTTP ${res.status}`;
  const fallbackCode: ApiErrorCode = "INTERNAL_ERROR";
  const fallbackRequestId = "REQ-UNSPECIFIED";

  try {
    const payload = await res.json() as ApiErrorEnvelope;
    const code = payload.error?.code;
    const message = payload.error?.message;
    const requestId = payload.error?.request_id;
    if (typeof code === "string" && typeof message === "string") {
      return new ApiClientError(
        res.status,
        code as ApiErrorCode,
        message,
        typeof requestId === "string" ? requestId : fallbackRequestId,
      );
    }
  } catch {
    // Keep deterministic fallback below.
  }

  return new ApiClientError(res.status, fallbackCode, fallbackMessage, fallbackRequestId);
}

async function resolveHeaders(accessToken: string | null): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  return headers;
}

async function resolveAccessToken(options?: ApiRequestOptions): Promise<string | null> {
  if (options?.accessToken !== undefined) {
    return options.accessToken;
  }
  return getAccessTokenForApi();
}

async function handleAuthFailure(err: ApiClientError, options?: ApiRequestOptions): Promise<void> {
  if (err.status !== 401 || err.code !== "UNAUTHENTICATED") {
    return;
  }
  if (options?.onUnauthenticated) {
    await options.onUnauthenticated();
    return;
  }
  await handleUnauthenticatedApiError();
}

export async function apiPost<T>(path: string, body: unknown, options?: ApiRequestOptions): Promise<T> {
  const accessToken = await resolveAccessToken(options);
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: await resolveHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const error = await parseApiError(res);
    await handleAuthFailure(error, options);
    throw error;
  }
  return res.json();
}

export async function apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const accessToken = await resolveAccessToken(options);
  const res = await fetch(`${API_BASE}${path}`, {
    headers: await resolveHeaders(accessToken),
  });
  if (!res.ok) {
    const error = await parseApiError(res);
    await handleAuthFailure(error, options);
    throw error;
  }
  return res.json();
}

export async function apiGetBlob(path: string, options?: ApiRequestOptions): Promise<Blob> {
  const accessToken = await resolveAccessToken(options);
  const headers: Record<string, string> = {};
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) {
    const error = await parseApiError(res);
    await handleAuthFailure(error, options);
    throw error;
  }
  return res.blob();
}

export function useApi() {
  return useMemo(() => ({
    createEdrBatch: (records: readonly Record<string, unknown>[]) =>
      apiPost<{ count: number; created: string[] }>("/edr/batch", { records }),

    createEdr: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/edr", input),

    runCalculation: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/calculation", input),

    generateDeclaration: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/declaration", input),

    generateFiling: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/generate-filing", input),

    generateAuditPackage: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/generate-audit-package", input),

    runExport: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/export", input),

    runFullPipeline: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/full-pipeline", input),

    runDemoLoadAtomic: () =>
      apiPost<Record<string, unknown>>("/demo-load-atomic", {}),

    getDemoWorkspaceState: () =>
      apiGet<DemoWorkspaceStateResponse>("/demo-workspace-state"),

    runDemoResetRuntime: () =>
      apiPost<DemoWorkspaceStateResponse>("/demo-reset-runtime", {}),

    recordDecision: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/governance/decision", input),

    recordAuthorization: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/governance/authorization", input),

    recordOverride: (input: Record<string, unknown>) =>
      apiPost<Record<string, unknown>>("/governance/override", input),

    getAllEdrs: () =>
      apiGet<readonly Record<string, unknown>[]>("/edr"),

    getEdr: (id: string) =>
      apiGet<Record<string, unknown>>(`/edr/${id}`),

    getAllCalculations: () =>
      apiGet<readonly Record<string, unknown>[]>("/calculation"),

    getCalculation: (id: string) =>
      apiGet<Record<string, unknown>>(`/calculation/${id}`),

    getAllDeclarations: () =>
      apiGet<readonly Record<string, unknown>[]>("/declaration"),

    getDeclaration: (id: string) =>
      apiGet<Record<string, unknown>>(`/declaration/${id}`),

    getAllFilings: () =>
      apiGet<readonly Record<string, unknown>[]>("/filing"),

    getFiling: (id: string) =>
      apiGet<Record<string, unknown>>(`/filing/${id}`),

    getAllAuditPackages: () =>
      apiGet<readonly Record<string, unknown>[]>("/audit-package"),

    getAuditPackage: (id: string) =>
      apiGet<Record<string, unknown>>(`/audit-package/${id}`),

    downloadExportZip: (filingId: string, auditPackageId: string) =>
      apiGetBlob(`/export/zip?filing_id=${encodeURIComponent(filingId)}&audit_package_id=${encodeURIComponent(auditPackageId)}`),

    getAllDecisions: () =>
      apiGet<readonly Record<string, unknown>[]>("/decision_log_entries"),

    getAllAuthorizations: () =>
      apiGet<readonly Record<string, unknown>[]>("/authorization_records"),

    getAllOverrides: () =>
      apiGet<readonly Record<string, unknown>[]>("/override_justification_records"),
  }), []);
}
