import type { IncomingMessage, ServerResponse } from "node:http";
import { isIP } from "node:net";

export function isHostedAuthOperationAllowed(method: string, path: string, query: URLSearchParams): boolean {
  if (method !== "POST") return false;
  const parameters = query.toString();
  return (path === "/auth/v1/token" && (parameters === "grant_type=password" || parameters === "grant_type=refresh_token")) ||
    (path === "/auth/v1/logout" && parameters === "scope=local");
}

export async function readHostedBody(req: IncomingMessage, limit: number): Promise<Buffer | null> {
  const length = req.headers["content-length"];
  if (typeof length === "string" && Number(length) > limit) {
    req.resume();
    return null;
  }

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

export async function handleHostedAuth(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  const rawUrl = req.url ?? "";
  const delimiter = rawUrl.indexOf("?");
  const path = delimiter < 0 ? rawUrl : rawUrl.slice(0, delimiter);
  const rawQuery = delimiter < 0 ? "" : rawUrl.slice(delimiter + 1);
  const query = new URLSearchParams(rawQuery);
  if (!isHostedAuthOperationAllowed(req.method ?? "", path, query) || query.toString() !== rawQuery) {
    req.resume();
    res.writeHead(405, { "Content-Type": "application/json" }).end(JSON.stringify({
      code: 405, msg: "Auth operation is not available in the demo",
    }));
    return;
  }

  const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const projectUrl = process.env["SUPABASE_URL"];
  if (!serviceKey || !projectUrl) {
    unavailable(res);
    return;
  }

  try {
    const body = await readHostedBody(req, 8 * 1024);
    if (!body) {
      res.writeHead(413, { "Content-Type": "application/json" }).end(JSON.stringify({
        code: 413, msg: "Request body is too large",
      }));
      return;
    }
    const headers = new Headers({ apikey: serviceKey });
    for (const name of ["content-type", "x-supabase-api-version"]) {
      const value = req.headers[name];
      if (typeof value === "string") headers.set(name, value);
    }
    const authorization = req.headers.authorization;
    if (path === "/auth/v1/logout" && typeof authorization === "string") {
      headers.set("authorization", authorization);
    }
    const visitor = req.headers["x-vercel-forwarded-for"];
    if (process.env["VERCEL"] === "1" && typeof visitor === "string" && isIP(visitor)) {
      headers.set("sb-forwarded-for", visitor);
    }
    const upstream = await fetch(new URL(rawUrl, projectUrl), {
      method: "POST",
      headers,
      body: new Uint8Array(body),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (upstream.status >= 500) {
      await upstream.body?.cancel();
      unavailable(res);
      return;
    }
    const result = await upstream.arrayBuffer();
    const responseHeaders: Record<string, string> = {};
    for (const name of ["content-type", "x-sb-error-code", "x-supabase-api-version", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders[name] = value;
    }
    res.writeHead(upstream.status, responseHeaders).end(Buffer.from(result));
  } catch {
    unavailable(res);
  }
}

function unavailable(res: ServerResponse): void {
  res.writeHead(503, { "Content-Type": "application/json" }).end(JSON.stringify({
    code: 503, msg: "Demo sign-in service is temporarily unavailable",
  }));
}
