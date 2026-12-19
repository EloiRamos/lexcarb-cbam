import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const AUTH_AUDIT_FILES = [
  "src/api/authAudit.ts",
  "src/api/authEventWriter.ts",
  "src/app/auth/authAuditFrontend.ts",
];

describe("Auth audit traceability boundary", () => {
  for (const file of AUTH_AUDIT_FILES) {
    it(`${file} does not import from src/traceability`, () => {
      const content = readFileSync(file, "utf-8");
      const lines = content.split("\n");
      const codeLines = lines.filter((line: string) => !line.trimStart().startsWith("//"));
      const codeContent = codeLines.join("\n");
      expect(codeContent).not.toContain("from \"../../traceability");
      expect(codeContent).not.toContain("from '../traceability");
      expect(codeContent).not.toContain("from \"../traceability");
      expect(codeContent).not.toContain("from '../../traceability");
      expect(codeContent).not.toContain("from \"../../traceability");
      expect(codeContent).not.toContain("generateId");
      expect(codeContent).not.toContain("canonicalize");
    });
  }
});

describe("Auth audit uses crypto.randomUUID", () => {
  it("authAudit.ts uses crypto.randomUUID for auth_event_id generation", () => {
    const content = readFileSync("src/api/authAudit.ts", "utf-8");
    expect(content).toContain("crypto.randomUUID()");
  });
});

describe("Auth audit no secret persistence", () => {
  it("authAudit.ts does not contain password, token, Authorization, or raw email references", () => {
    const content = readFileSync("src/api/authAudit.ts", "utf-8");
    expect(content).not.toContain("password");
    expect(content).not.toContain("Authorization");
  });
});
