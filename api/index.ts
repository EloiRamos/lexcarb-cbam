import type { IncomingMessage, ServerResponse } from "node:http";
import { handleHostedRequest } from "../src/api/hosted.js";
import { handleHostedAuth } from "../src/api/hostedAuth.js";

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.url?.startsWith("/auth/v1/")) {
    await handleHostedAuth(req, res);
    return;
  }
  await handleHostedRequest(req, res);
}
