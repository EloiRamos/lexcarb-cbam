import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createServer, type Server } from "node:http";
import { handleRequest } from "./server.js";
import { initializeDemoRuntime } from "./routes.js";

import { validateRequiredEnv } from "./auth.js";

export function startServer(port = 3456): Server {
  const server = createServer(handleRequest);

  server.listen(port, "127.0.0.1", () => {
    console.log(`LEXCARB API listening on http://127.0.0.1:${port}`);
  });

  return server;
}

const envResult = validateRequiredEnv();
if (!envResult.valid) {
  console.error(`Missing or unsuitable environment variables: ${envResult.missing.join(", ")}`);
  process.exit(1);
}

const envPort = process.env["PORT"];
const port = envPort ? Number.parseInt(envPort, 10) : 3456;

void initializeDemoRuntime().then(() => {
  startServer(Number.isFinite(port) ? port : 3456);
}).catch(() => {
  console.error("Failed to initialize demo runtime context");
  process.exitCode = 1;
});
