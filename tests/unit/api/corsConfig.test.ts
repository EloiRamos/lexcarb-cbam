import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
  isPublicHealthRoute: vi.fn(() => false),
}));

import { isAllowedOrigin } from "../../../src/api/server.js";

describe("CORS allow-list configuration", () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    originalEnv["CORS_ALLOWED_ORIGIN"] = process.env["CORS_ALLOWED_ORIGIN"];
    delete process.env["CORS_ALLOWED_ORIGIN"];
  });

  afterEach(() => {
    if (originalEnv["CORS_ALLOWED_ORIGIN"] !== undefined) {
      process.env["CORS_ALLOWED_ORIGIN"] = originalEnv["CORS_ALLOWED_ORIGIN"];
    } else {
      delete process.env["CORS_ALLOWED_ORIGIN"];
    }
  });

  describe("local dev origins", () => {
    it("denies unconfigured http://localhost:5173", () => {
      expect(isAllowedOrigin("http://localhost:5173")).toBe(false);
    });

    it("denies unconfigured http://127.0.0.1:5173", () => {
      expect(isAllowedOrigin("http://127.0.0.1:5173")).toBe(false);
    });
  });

  describe("configured production origin", () => {
    it("allows origin from CORS_ALLOWED_ORIGIN env var", () => {
      process.env["CORS_ALLOWED_ORIGIN"] = "https://app.example.com";
      expect(isAllowedOrigin("https://app.example.com")).toBe(true);
    });

    it("allows multiple comma-separated origins", () => {
      process.env["CORS_ALLOWED_ORIGIN"] = "https://app.example.com, https://staging.example.com";
      expect(isAllowedOrigin("https://app.example.com")).toBe(true);
      expect(isAllowedOrigin("https://staging.example.com")).toBe(true);
    });
  });

  describe("Vercel preview origins", () => {
    it("denies unconfigured project previews", () => {
      expect(isAllowedOrigin("https://lexcarb-abc123.vercel.app")).toBe(false);
    });

    it("denies unconfigured branch previews", () => {
      expect(isAllowedOrigin("https://lexcarb-git-feature-x1y2.vercel.app")).toBe(false);
    });

    it("rejects non-project vercel.app origins", () => {
      expect(isAllowedOrigin("https://other-project.vercel.app")).toBe(false);
    });

    it("rejects arbitrary *.vercel.app origins not matching project slug", () => {
      expect(isAllowedOrigin("https://random-app.vercel.app")).toBe(false);
    });
  });

  describe("unknown origins", () => {
    it("denies unknown origin without CORS_ALLOWED_ORIGIN set", () => {
      expect(isAllowedOrigin("https://evil.example.com")).toBe(false);
    });

    it("denies unknown origin even with CORS_ALLOWED_ORIGIN set", () => {
      process.env["CORS_ALLOWED_ORIGIN"] = "https://app.example.com";
      expect(isAllowedOrigin("https://evil.example.com")).toBe(false);
    });

    it("denies wildcard origin string", () => {
      expect(isAllowedOrigin("*")).toBe(false);
    });
  });
});
