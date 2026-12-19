import { afterEach, describe, expect, it, vi } from "vitest";

const authClientMocks = vi.hoisted(() => ({
  getAccessTokenForApi: vi.fn(async () => null as string | null),
  handleUnauthenticatedApiError: vi.fn(async () => undefined),
}));

vi.mock("../../../src/app/auth/client.js", () => authClientMocks);

import { ApiClientError, apiGet, apiGetBlob, apiPost, resolveApiBase } from "../../../src/app/hooks/useApi.ts";

afterEach(() => {
  vi.restoreAllMocks();
  authClientMocks.getAccessTokenForApi.mockReset();
  authClientMocks.getAccessTokenForApi.mockResolvedValue(null);
  authClientMocks.handleUnauthenticatedApiError.mockReset();
  authClientMocks.handleUnauthenticatedApiError.mockResolvedValue(undefined);
});

describe("useApi error preservation", () => {
  it("apiPost preserves status, code, and message from server envelope", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({
        error: {
          code: "INVALID_REQUEST_BODY",
          message: "Invalid request body",
          request_id: "REQ-POST-1",
        },
      }),
    })));

    await expect(apiPost("/edr", {})).rejects.toEqual(expect.objectContaining({
      status: 400,
      code: "INVALID_REQUEST_BODY",
      message: "Invalid request body",
      requestId: "REQ-POST-1",
    }));
  });

  it("apiGet preserves status, code, and message from server envelope", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({
        error: {
          code: "ROUTE_NOT_FOUND",
          message: "Route not found",
          request_id: "REQ-GET-1",
        },
      }),
    })));

    await expect(apiGet("/edr/missing")).rejects.toEqual(expect.objectContaining({
      status: 404,
      code: "ROUTE_NOT_FOUND",
      message: "Route not found",
      requestId: "REQ-GET-1",
    }));
  });

  it("falls back deterministically when error body is unreadable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error("invalid json");
      },
    })));

    try {
      await apiGet("/edr");
      throw new Error("Expected apiGet to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      expect(err).toEqual(expect.objectContaining({
        status: 500,
        code: "INTERNAL_ERROR",
        message: "HTTP 500",
        requestId: "REQ-UNSPECIFIED",
      }));
    }
  });

  it("attaches bearer token when session token exists", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-123");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGet("/edr");

    expect(fetchMock).toHaveBeenCalledWith("/api/edr", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-123",
      },
    });
  });

  it("attaches bearer token for GET /api/demo-workspace-state", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-demo-get");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ runtime_status: "EMPTY" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGet("/demo-workspace-state");

    expect(fetchMock).toHaveBeenCalledWith("/api/demo-workspace-state", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-demo-get",
      },
    });
  });

  it("attaches bearer token for POST /api/demo-reset-runtime", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-demo-reset");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ runtime_status: "EMPTY" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiPost("/demo-reset-runtime", {});

    expect(fetchMock).toHaveBeenCalledWith("/api/demo-reset-runtime", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-demo-reset",
      },
      body: "{}",
    });
  });

  it("attaches bearer token for POST /api/demo-load-atomic", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-demo-load");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 201,
      json: async () => ({ ok: true }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiPost("/demo-load-atomic", {});

    expect(fetchMock).toHaveBeenCalledWith("/api/demo-load-atomic", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-demo-load",
      },
      body: "{}",
    });
  });

  it("triggers deterministic unauthenticated transition handler on 401 UNAUTHENTICATED", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({
        error: {
          code: "UNAUTHENTICATED",
          message: "Authentication required",
          request_id: "REQ-UNSPECIFIED",
        },
      }),
    })));

    await expect(apiGet("/edr")).rejects.toEqual(expect.objectContaining({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required",
      requestId: "REQ-UNSPECIFIED",
    }));
    expect(authClientMocks.handleUnauthenticatedApiError).toHaveBeenCalledTimes(1);
  });
});

describe("resolveApiBase URL construction", () => {
  it("returns /api when no env vars set in dev mode", () => {
    expect(resolveApiBase({ PROD: false })).toBe("/api");
  });

  it("appends /api when VITE_API_BASE_URL lacks /api suffix", () => {
    expect(resolveApiBase({ VITE_API_BASE_URL: "https://api.example.com", PROD: true }))
      .toBe("https://api.example.com/api");
  });

  it("does not double /api when VITE_API_BASE_URL already ends with /api", () => {
    expect(resolveApiBase({ VITE_API_BASE_URL: "https://api.example.com/api", PROD: true }))
      .toBe("https://api.example.com/api");
  });

  it("strips trailing slashes before appending /api", () => {
    expect(resolveApiBase({ VITE_API_BASE_URL: "https://api.example.com/", PROD: true }))
      .toBe("https://api.example.com/api");
  });

  it("strips trailing slashes when URL already ends with /api/", () => {
    expect(resolveApiBase({ VITE_API_BASE_URL: "https://api.example.com/api/", PROD: true }))
      .toBe("https://api.example.com/api");
  });

  it("throws in production when VITE_API_BASE_URL is missing", () => {
    expect(() => resolveApiBase({ PROD: true }))
      .toThrow("[LexCarb] VITE_API_BASE_URL is required in production.");
  });

  it("frontend demo-reset-runtime calls /api/demo-reset-runtime exactly", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-reset");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ runtime_status: "EMPTY" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiPost("/demo-reset-runtime", {});

    expect(fetchMock).toHaveBeenCalledWith("/api/demo-reset-runtime", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-reset",
      },
      body: "{}",
    });
  });
});

describe("apiGetBlob authenticated blob download", () => {
  it("uses resolved API base URL for export/zip path", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-zip-1");

    const fakeBlob = new Blob(["PK-FAKE"], { type: "application/zip" });
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => fakeBlob,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/export/zip?filing_id=FO-001&audit_package_id=AEP-001",
      { headers: { Authorization: "Bearer token-zip-1" } },
    );
    expect(result).toBe(fakeBlob);
  });

  it("attaches Authorization bearer token from session", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-zip-auth");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => new Blob([], { type: "application/zip" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");

    const callArgs = fetchMock.mock.calls[0]!;
    const headers = callArgs[1]!.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer token-zip-auth");
  });

  it("does not include Content-Type header (binary GET)", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-zip-noct");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => new Blob([], { type: "application/zip" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");

    const callArgs = fetchMock.mock.calls[0]!;
    const headers = callArgs[1]!.headers as Record<string, string>;
    expect(headers).not.toHaveProperty("Content-Type");
  });

  it("sends request without Authorization when no token available", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue(null);

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => new Blob([], { type: "application/zip" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");

    const callArgs = fetchMock.mock.calls[0]!;
    const headers = callArgs[1]!.headers as Record<string, string>;
    expect(headers).not.toHaveProperty("Authorization");
  });

  it("throws ApiClientError on 401 UNAUTHENTICATED", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({
        error: {
          code: "UNAUTHENTICATED",
          message: "Authentication required",
          request_id: "REQ-UNSPECIFIED",
        },
      }),
    })));

    await expect(apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001")).rejects.toEqual(
      expect.objectContaining({
        status: 401,
        code: "UNAUTHENTICATED",
        message: "Authentication required",
      }),
    );
    expect(authClientMocks.handleUnauthenticatedApiError).toHaveBeenCalledTimes(1);
  });

  it("throws ApiClientError on 500 and does not call unauthenticated handler", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
          request_id: "REQ-SERVER-1",
        },
      }),
    })));

    await expect(apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001")).rejects.toEqual(
      expect.objectContaining({
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        requestId: "REQ-SERVER-1",
      }),
    );
    expect(authClientMocks.handleUnauthenticatedApiError).not.toHaveBeenCalled();
  });

  it("returns Blob from successful response", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-blob-ok");

    const fakeBlob = new Blob(["zip-content"], { type: "application/zip" });
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => fakeBlob,
    })));

    const result = await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");
    expect(result).toBeInstanceOf(Blob);
    expect(result).toBe(fakeBlob);
  });

  it("uses resolved API base with VITE_API_BASE_URL for production URL", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-prod");

    const prodBase = resolveApiBase({
      VITE_API_BASE_URL: "https://api.example.com",
      PROD: true,
    });
    expect(prodBase).toBe("https://api.example.com/api");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      blob: async () => new Blob([], { type: "application/zip" }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGetBlob("/export/zip?filing_id=FO-001&audit_package_id=AEP-001");

    const callUrl = fetchMock.mock.calls[0]![0] as string;
    expect(callUrl).toContain("/api/export/zip");
  });
});

describe("Governance read paths use authenticated apiGet", () => {
  it("attaches bearer token for GET /api/decision_log_entries", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-decisions");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [],
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGet<readonly Record<string, unknown>[]>("/decision_log_entries");

    expect(fetchMock).toHaveBeenCalledWith("/api/decision_log_entries", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-decisions",
      },
    });
  });

  it("attaches bearer token for GET /api/authorization_records", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-auths");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [],
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGet<readonly Record<string, unknown>[]>("/authorization_records");

    expect(fetchMock).toHaveBeenCalledWith("/api/authorization_records", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-auths",
      },
    });
  });

  it("attaches bearer token for GET /api/override_justification_records", async () => {
    authClientMocks.getAccessTokenForApi.mockResolvedValue("token-overrides");

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [],
    }));
    vi.stubGlobal("fetch", fetchMock);

    await apiGet<readonly Record<string, unknown>[]>("/override_justification_records");

    expect(fetchMock).toHaveBeenCalledWith("/api/override_justification_records", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-overrides",
      },
    });
  });
});
