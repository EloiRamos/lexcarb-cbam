import type { IncomingMessage, ServerResponse } from "node:http";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routeHandlers = vi.hoisted(() => {
  const createHandler = (name: string) =>
    vi.fn(async (_req: IncomingMessage, res: ServerResponse) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ handler: name }));
    });

  return {
    handleBatchEdr: createHandler("handleBatchEdr"),
    handleCreateEdr: createHandler("handleCreateEdr"),
    handleGetAllEdrs: createHandler("handleGetAllEdrs"),
    handleGetEdrById: createHandler("handleGetEdrById"),
    handleCalculate: createHandler("handleCalculate"),
    handleGetAllCalculations: createHandler("handleGetAllCalculations"),
    handleGetCalculationById: createHandler("handleGetCalculationById"),
    handleDeclaration: createHandler("handleDeclaration"),
    handleGetAllDeclarations: createHandler("handleGetAllDeclarations"),
    handleGetDeclarationById: createHandler("handleGetDeclarationById"),
    handleGenerateFiling: createHandler("handleGenerateFiling"),
    handleGetAllFilings: createHandler("handleGetAllFilings"),
    handleGetFilingById: createHandler("handleGetFilingById"),
    handleGenerateAuditPackage: createHandler("handleGenerateAuditPackage"),
    handleGetAllAuditPackages: createHandler("handleGetAllAuditPackages"),
    handleGetAuditPackageById: createHandler("handleGetAuditPackageById"),
    handleExport: createHandler("handleExport"),
    handleExportZip: createHandler("handleExportZip"),
    handleFullPipeline: createHandler("handleFullPipeline"),
    handleDemoLoadAtomic: createHandler("handleDemoLoadAtomic"),
    handleGetDemoWorkspaceState: createHandler("handleGetDemoWorkspaceState"),
    handleDemoResetRuntime: createHandler("handleDemoResetRuntime"),
    handleRecordDecision: createHandler("handleRecordDecision"),
    handleRecordAuthorization: createHandler("handleRecordAuthorization"),
    handleRecordOverride: createHandler("handleRecordOverride"),
    handleGetAllDecisions: createHandler("handleGetAllDecisions"),
    handleGetAllAuthorizations: createHandler("handleGetAllAuthorizations"),
    handleGetAllOverrides: createHandler("handleGetAllOverrides"),
  };
});

const authBehavior = vi.hoisted(() => ({
  claims: { error: null as unknown, data: { claims: { sub: "00000000-0000-4000-8000-000000000001", iss: "https://example.supabase.co/auth/v1", aud: "authenticated", exp: 4102444800, session_id: "00000000-0000-4000-8000-000000000002" } } },
  user: { error: null as unknown, data: { user: { id: "00000000-0000-4000-8000-000000000001" } } },
}));

const createClientMock = vi.hoisted(() => vi.fn(() => ({
  auth: {
    getClaims: vi.fn(async () => authBehavior.claims),
    getUser: vi.fn(async () => authBehavior.user),
  },
  rpc: vi.fn(() => ({ abortSignal: vi.fn(async () => ({ data: true, error: null })) })),
})));

vi.mock("../../../src/api/routes.js", () => routeHandlers);
vi.mock("@supabase/supabase-js", () => ({ createClient: createClientMock }));

import { handleRequest, matchRoute } from "../../../src/api/server.js";

interface ResponseState {
  statusCode: number;
  body: string;
}

function mockReq(
  method: string,
  url: string,
  headers: Record<string, string> = {},
): IncomingMessage {
  return { method, url, headers } as IncomingMessage;
}

function mockRes(): { response: ServerResponse; state: ResponseState } {
  const state: ResponseState = { statusCode: 200, body: "" };

  const response = {
    writeHead: (statusCode: number) => {
      state.statusCode = statusCode;
      return response;
    },
    end: (data?: string) => {
      state.body = data ?? "";
      return response;
    },
    setHeader: () => response,
  } as unknown as ServerResponse;

  return { response, state };
}

async function flushAsyncWork(): Promise<void> {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

describe("POST /api/demo-reset-runtime route registration and dispatch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const handler of Object.values(routeHandlers)) {
      handler.mockClear();
    }

    process.env["AUTH_REQUIRED"] = "true";
    process.env["AUTHORIZED_SUBJECT_ID"] = "00000000-0000-4000-8000-000000000001";
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "service-role";

    authBehavior.claims = { error: null, data: { claims: { sub: "00000000-0000-4000-8000-000000000001", iss: "https://example.supabase.co/auth/v1", aud: "authenticated", exp: 4102444800, session_id: "00000000-0000-4000-8000-000000000002" } } };
    authBehavior.user = { error: null, data: { user: { id: "00000000-0000-4000-8000-000000000001" } } };
  });

  it("matchRoute resolves POST /api/demo-reset-runtime to handleDemoResetRuntime", () => {
    const handler = matchRoute("POST", "/api/demo-reset-runtime");
    expect(handler).toBe(routeHandlers.handleDemoResetRuntime);
  });

  it("matchRoute does not resolve GET /api/demo-reset-runtime", () => {
    const handler = matchRoute("GET", "/api/demo-reset-runtime");
    expect(handler).toBeNull();
  });

  it("returns 401 UNAUTHENTICATED when no token is provided", async () => {
    const req = mockReq("POST", "/api/demo-reset-runtime");
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(state.statusCode).toBe(401);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "UNAUTHENTICATED",
        message: "Authentication required",
        request_id: "REQ-UNSPECIFIED",
      },
    });
    expect(routeHandlers.handleDemoResetRuntime).not.toHaveBeenCalled();
  });

  it("dispatches to handleDemoResetRuntime when authenticated", async () => {
    authBehavior.claims = { error: null, data: { claims: { sub: "00000000-0000-4000-8000-000000000001", iss: "https://example.supabase.co/auth/v1", aud: "authenticated", exp: 4102444800, session_id: "00000000-0000-4000-8000-000000000002" } } };

    const req = mockReq("POST", "/api/demo-reset-runtime", {
      authorization: "Bearer valid-token",
    });
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(routeHandlers.handleDemoResetRuntime).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
  });

  it("returns 404 for /demo-reset-runtime without /api prefix", async () => {
    const req = mockReq("POST", "/demo-reset-runtime", {
      authorization: "Bearer valid-token",
    });
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(state.statusCode).toBe(404);
    expect(routeHandlers.handleDemoResetRuntime).not.toHaveBeenCalled();
  });
});
