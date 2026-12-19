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

vi.mock("../../../src/api/routes.js", () => routeHandlers);
vi.mock("../../../src/api/auth.js", () => ({
  enforceApiAuth: vi.fn(async () => true),
  isPublicHealthRoute: vi.fn((method: string, url: string) => method === "GET" && url === "/api/health"),
}));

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
  } as unknown as ServerResponse;

  return { response, state };
}

async function flushAsyncWork(): Promise<void> {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

describe("route resolution", () => {
  beforeEach(() => {
    for (const handler of Object.values(routeHandlers)) {
      handler.mockClear();
    }
  });

  it("resolves valid GET route", async () => {
    const req = mockReq("GET", "/api/edr");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("GET", "/api/edr")).toBe(routeHandlers.handleGetAllEdrs);
    expect(routeHandlers.handleGetAllEdrs).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ handler: "handleGetAllEdrs" });
  });

  it("resolves valid POST route", async () => {
    const req = mockReq("POST", "/api/edr");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("POST", "/api/edr")).toBe(routeHandlers.handleCreateEdr);
    expect(routeHandlers.handleCreateEdr).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ handler: "handleCreateEdr" });
  });

  it("resolves demo-load-atomic POST route", async () => {
    const req = mockReq("POST", "/api/demo-load-atomic");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("POST", "/api/demo-load-atomic")).toBe(routeHandlers.handleDemoLoadAtomic);
    expect(routeHandlers.handleDemoLoadAtomic).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ handler: "handleDemoLoadAtomic" });
  });

  it("resolves demo-workspace-state GET route", async () => {
    const req = mockReq("GET", "/api/demo-workspace-state");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("GET", "/api/demo-workspace-state")).toBe(routeHandlers.handleGetDemoWorkspaceState);
    expect(routeHandlers.handleGetDemoWorkspaceState).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ handler: "handleGetDemoWorkspaceState" });
  });

  it("resolves demo-reset-runtime POST route", async () => {
    const req = mockReq("POST", "/api/demo-reset-runtime");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("POST", "/api/demo-reset-runtime")).toBe(routeHandlers.handleDemoResetRuntime);
    expect(routeHandlers.handleDemoResetRuntime).toHaveBeenCalledTimes(1);
    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ handler: "handleDemoResetRuntime" });
  });

  it("does not fallback to GET handler on unsupported method for existing GET path", async () => {
    const req = mockReq("PATCH", "/api/edr");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("PATCH", "/api/edr")).toBeNull();
    expect(routeHandlers.handleGetAllEdrs).not.toHaveBeenCalled();
    expect(state.statusCode).toBe(405);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "METHOD_NOT_ALLOWED",
        message: "Method not allowed",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns deterministic method-not-allowed response for unsupported method", async () => {
    const req = mockReq("DELETE", "/api/edr");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(state.statusCode).toBe(405);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "METHOD_NOT_ALLOWED",
        message: "Method not allowed",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns deterministic not-found response for unsupported path", async () => {
    const req = mockReq("GET", "/api/not-a-route");
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(matchRoute("GET", "/api/not-a-route")).toBeNull();
    expect(state.statusCode).toBe(404);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "ROUTE_NOT_FOUND",
        message: "Route not found",
        request_id: "REQ-UNSPECIFIED",
      },
    });
  });

  it("returns internal error envelope when route handler rejects", async () => {
    routeHandlers.handleCreateEdr.mockImplementationOnce(async () => {
      throw new Error("unexpected");
    });
    const req = mockReq("POST", "/api/edr", { "x-request-id": "REQ-123" });
    const { response: res, state } = mockRes();

    handleRequest(req, res);
    await flushAsyncWork();

    expect(state.statusCode).toBe(500);
    expect(JSON.parse(state.body)).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        request_id: "REQ-123",
      },
    });
  });
});
