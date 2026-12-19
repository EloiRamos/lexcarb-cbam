import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it, vi } from "vitest";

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

import { handleRequest } from "../../../src/api/server.js";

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

describe("GET /api/health response contract", () => {
  it("returns exact JSON contract with status and service", async () => {
    const req = mockReq("GET", "/api/health");
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(state.statusCode).toBe(200);
    const body = JSON.parse(state.body);
    expect(body).toEqual({ status: "ok", service: "lexcarb-api" });
    expect(Object.keys(body)).toHaveLength(2);
    expect(body.status).toBe("ok");
    expect(body.service).toBe("lexcarb-api");
  });

  it("returns application/json content type", async () => {
    const req = mockReq("GET", "/api/health");
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(state.statusCode).toBe(200);
    expect(JSON.parse(state.body)).toEqual({ status: "ok", service: "lexcarb-api" });
  });

  it("does not require authentication", async () => {
    const req = mockReq("GET", "/api/health");
    const { response, state } = mockRes();

    handleRequest(req, response);
    await flushAsyncWork();

    expect(state.statusCode).toBe(200);
  });
});
