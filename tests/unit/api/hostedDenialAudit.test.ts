import { once } from "node:events";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const SUBJECT = "11111111-1111-4111-8111-111111111111";
const SESSION = "22222222-2222-4222-8222-222222222222";
const DENIED = {
  error: { code: "UNAUTHENTICATED", message: "Authentication required", request_id: "REQ-UNSPECIFIED" },
};

async function listen(server: Server): Promise<string> {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + (server.address() as AddressInfo).port;
}

async function close(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}

describe("hosted 401 responses wait for their audit write", () => {
  let write: "ok" | "error" | "stall" = "ok";
  let rows: Record<string, unknown>[] = [];
  let reads = 0;
  let live = false;
  let onWrite: () => void = () => {};
  let database: Server;
  let databaseUrl: string;
  let hosted: Server | undefined;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeAll(async () => {
    database = createServer((req, res) => {
      void (async () => {
        let body = "";
        for await (const chunk of req) body += String(chunk);
        const json = (status: number, value: unknown) =>
          res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));
        if (req.url?.startsWith("/auth/v1/user")) return json(200, { id: SUBJECT, aud: "authenticated", is_anonymous: false });
        if (req.url?.includes("/rpc/lexcarb_session_is_live")) return json(200, live);
        if (req.method === "POST" && req.url?.includes("/auth_event_records")) {
          onWrite();
          if (write === "stall") return undefined;
          if (write === "error") return json(500, { message: "unavailable" });
          rows.push(JSON.parse(body) as Record<string, unknown>);
          return res.writeHead(201).end();
        }
        reads += 1;
        return json(200, []);
      })();
    });
    databaseUrl = await listen(database);
  });
  afterAll(() => close(database));

  beforeEach(() => {
    vi.resetModules();
    write = "ok";
    rows = [];
    reads = 0;
    live = false;
    vi.stubEnv("SUPABASE_URL", databaseUrl);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "stub");
    vi.stubEnv("AUTH_REQUIRED", "true");
    vi.stubEnv("CORS_ALLOWED_ORIGIN", "http://127.0.0.1");
    vi.stubEnv("AUTHORIZED_SUBJECT_ID", SUBJECT);
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(async () => {
    if (hosted) await close(hosted);
    hosted = undefined;
    vi.doUnmock("../../../src/api/server.js");
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  async function request(headers: Record<string, string> = {}, path = "/api/edr") {
    const { handleHostedRequest } = await import("../../../src/api/hosted.js");
    let response: ServerResponse | undefined;
    const endedWhenWritten = new Promise<boolean>(resolve => {
      onWrite = () => resolve(response?.writableEnded === true);
    });
    hosted = createServer((req: IncomingMessage, res: ServerResponse) => {
      response = res;
      void handleHostedRequest(req, res);
    });
    const result = await fetch(await listen(hosted) + path, { headers });
    const bytes = Buffer.from(await result.arrayBuffer());
    return { status: result.status, bytes, rowsAtResponse: rows.length, endedWhenWritten };
  }

  function token(): string {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    return [encode({ alg: "HS256", typ: "JWT" }), encode({
      iss: databaseUrl + "/auth/v1", aud: "authenticated", sub: SUBJECT, session_id: SESSION, iat: now, exp: now + 600,
    }), Buffer.from("signature").toString("base64url")].join(".");
  }

  it.each([
    ["missing", () => ({})],
    ["malformed", () => ({ Authorization: "Bearer malformed" })],
    ["revoked", () => ({ Authorization: "Bearer " + token() })],
  ])("keeps the response open until the write for a %s token has settled", async (_name, headers) => {
    const result = await request(headers() as Record<string, string>);
    expect(await result.endedWhenWritten).toBe(false);
    expect(result.status).toBe(401);
    expect(JSON.parse(result.bytes.toString())).toEqual(DENIED);
    expect(result.rowsAtResponse).toBe(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ route: "/api/edr", status_code: 401, source: "backend" });
    expect(warn).not.toHaveBeenCalled();
  });

  it("accepts the same token while its session is live", async () => {
    live = true;
    const result = await request({ Authorization: "Bearer " + token() });
    expect(result.status).toBe(200);
    expect(rows).toHaveLength(0);
  });

  it("still refuses when the write fails", async () => {
    write = "error";
    const result = await request();
    expect(result.status).toBe(401);
    expect(JSON.parse(result.bytes.toString())).toEqual(DENIED);
    expect(warn.mock.calls).toEqual([["Auth audit write failed"]]);
  });

  it("still refuses at the limit when the write never settles, without running the route", async () => {
    write = "stall";
    const started = performance.now();
    const result = await request();
    expect(performance.now() - started).toBeGreaterThanOrEqual(2_900);
    expect(result.status).toBe(401);
    expect(JSON.parse(result.bytes.toString())).toEqual(DENIED);
    expect(warn.mock.calls).toEqual([["Auth audit write exceeded its limit"]]);
    expect(reads).toBe(6); // Start-up context reads only.
  }, 10_000);

  it("sends the refusal when the handler throws after writing it", async () => {
    vi.doMock("../../../src/api/server.js", () => ({
      handleRequestAsync: async (_req: IncomingMessage, res: ServerResponse) => {
        res.writeHead(401, { "Content-Type": "application/json" }).end("{}");
        throw new Error("late failure");
      },
    }));
    const started = performance.now();
    const result = await request();
    expect(result.status).toBe(401);
    expect(result.bytes.toString()).toBe("{}");
    expect(performance.now() - started).toBeLessThan(2_500);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([200, 400, 403, 404, 500])("does not hold a %s response and preserves its bytes", async status => {
    const payload = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0xff]);
    let finish: () => void = () => {};
    vi.doMock("../../../src/api/server.js", () => ({
      handleRequestAsync: async (_req: IncomingMessage, res: ServerResponse) => {
        res.writeHead(status, { "Content-Type": "application/zip" }).end(payload);
        await new Promise<void>(resolve => { finish = resolve; });
      },
    }));
    const started = performance.now();
    const result = await request();
    expect(performance.now() - started).toBeLessThan(2_500);
    expect(warn).not.toHaveBeenCalled();
    expect(result.status).toBe(status);
    expect(result.bytes.equals(payload)).toBe(true);
    finish();
  });
});
