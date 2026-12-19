import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  initializeDemoRuntime: vi.fn(async () => {}),
  validateRequiredEnv: vi.fn(() => ({ valid: true })),
  handleRequestAsync: vi.fn<typeof import("../../../src/api/server.js").handleRequestAsync>(),
}));
vi.mock("../../../src/api/routes.js", () => ({ initializeDemoRuntime: mocks.initializeDemoRuntime }));
vi.mock("../../../src/api/server.js", () => ({ handleRequestAsync: mocks.handleRequestAsync }));
vi.mock("../../../src/api/auth.js", () => ({ validateRequiredEnv: mocks.validateRequiredEnv }));

import { handleHostedRequest, isHostedRouteAllowed } from "../../../src/api/hosted.js";

const reads = ["edr", "edr/id", "calculation", "calculation/id", "declaration", "declaration/id",
  "filing", "filing/id", "audit-package", "audit-package/id", "export/zip", "demo-workspace-state",
  "decision_log_entries", "authorization_records", "override_justification_records", "health"];
const writes = ["edr/batch", "edr", "calculation", "declaration", "generate-filing", "generate-audit-package",
  "full-pipeline", "demo-load-atomic", "demo-reset-runtime", "governance/decision",
  "governance/authorization", "governance/override"];

describe("hosted API boundary", () => {
  it.each(reads)("allows GET %s", path => {
    expect(isHostedRouteAllowed("GET", "/api/" + path)).toBe(true);
  });
  it.each(["export", "auth-audit"])("allows POST %s", path => {
    expect(isHostedRouteAllowed("POST", "/api/" + path)).toBe(true);
  });
  it.each(writes)("refuses POST %s", path => {
    expect(isHostedRouteAllowed("POST", "/api/" + path)).toBe(false);
  });
  it.each([["GET", "/api/unknown"], ["OPTIONS", "/api/edr"], ["PUT", "/api/export"], ["GET", "/api/edr/id/extra"]])(
    "refuses %s %s",
    (method, path) => expect(isHostedRouteAllowed(method, path)).toBe(false),
  );

  async function send(path: string, value: string) {
    const req = Object.assign(Readable.from([Buffer.from(value)]), {
      method: "POST",
      url: path,
      headers: {},
    });
    const output = { status: 0, headers: new Headers(), body: "" };
    const res = {
      setHeader(name: string, value: string) { output.headers.set(name, value); },
      writeHead(status: number) { output.status = status; return res; },
      end(body: Buffer | string) { output.body = String(body); return res; },
    };
    await handleHostedRequest(req as unknown as IncomingMessage, res as unknown as ServerResponse);
    return output;
  }

  beforeEach(() => {
    mocks.handleRequestAsync.mockReset();
    mocks.handleRequestAsync.mockImplementation(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      res.writeHead(200).end(Buffer.concat(chunks));
    });
  });
  it("refuses a write before initializing storage or dispatching", async () => {
    const response = await send("/api/edr", "{}");
    expect(response.status).toBe(405);
    expect(JSON.parse(response.body)).toMatchObject({ error: { code: "METHOD_NOT_ALLOWED" } });
    expect(mocks.initializeDemoRuntime).not.toHaveBeenCalled();
    expect(mocks.handleRequestAsync).not.toHaveBeenCalled();
  });
  it.each([["auth-audit", 2], ["export", 256]])("caps %s at the specified size", async (path, limit) => {
    const response = await send("/api/" + path, "a".repeat(limit * 1024 + 1));
    expect(response.status).toBe(413);
    expect(mocks.handleRequestAsync).not.toHaveBeenCalled();
  });
  it("preserves bytes of allowed bodies when replaying the accepted handler", async () => {
    const body = '{"value":"déclaré"}';
    const response = await send("/api/export", body);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.body).toBe(body);
    expect(mocks.handleRequestAsync).toHaveBeenCalledTimes(1);
  });
});
