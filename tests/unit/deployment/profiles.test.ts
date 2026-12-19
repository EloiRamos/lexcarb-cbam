import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const load = (path: string) => readFileSync(path, "utf8");

it("keeps the hosted server outside the local build and entry point", () => {
  expect(load("src/api/index.ts")).not.toMatch(/hosted/i);
  const context = load(".dockerignore").split("\n");
  expect(context[0]).toBe("**");
  expect(context).toContain("src/api/hosted.ts");
  expect(context).toContain("src/api/hostedAuth.ts");
  expect(context).not.toContain("!api/**");
  expect(load("compose.yaml")).not.toMatch(/VERCEL|VITE_DEMO_/);
});

it("pins both runtime images and confines the local services", () => {
  const dockerfile = load("Dockerfile");
  expect(dockerfile).toMatch(/FROM node:24\.21\.0-bookworm-slim@sha256:[0-9a-f]{64} AS api/);
  expect(dockerfile).toMatch(/FROM nginxinc\/nginx-unprivileged:[^@]+@sha256:[0-9a-f]{64} AS web/);
  expect(dockerfile).toContain("USER node");
  expect(dockerfile).toContain("USER 101:101");
  const compose = load("compose.yaml");
  expect(compose.match(/^\s+ports:/gm)).toHaveLength(1);
  expect(compose).toContain('"127.0.0.1:5173:8080"');
  expect(compose).toContain("network_mode: service:web");
  expect(compose).toContain("read_only: true");
  expect(compose).toContain("cap_drop: [ALL]");
  expect(compose).toContain("no-new-privileges:true");
  expect(compose).not.toContain("docker.sock");
  expect(load("deploy/local/nginx.conf")).toContain("listen 127.0.0.1:55421;");
});

it.each(["other-project", "lexcarb-UPPER", "lexcarb-" + "a".repeat(31), "lexcarb-"])(
  "refuses invalid project %s before invoking Docker",
  project => {
    expect(() => execFileSync(process.execPath, ["scripts/local-container.mjs", "status"], {
      env: { ...process.env, LEXCARB_LOCAL_PROJECT: project },
      stdio: "pipe",
    })).toThrow("Invalid local project name");
  },
);
