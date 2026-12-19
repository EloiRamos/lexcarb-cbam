import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readFilesRecursive(pathname: string): string[] {
  const entries = readdirSync(pathname);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(pathname, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      files.push(...readFilesRecursive(fullPath));
      continue;
    }
    files.push(fullPath);
  }

  return files;
}

describe("frontend auth key boundary", () => {
  it("does not include service role key references in frontend auth code paths", () => {
    const sourceFiles = [
      "src/app/main.tsx",
      "src/app/hooks/useApi.ts",
      ...readFilesRecursive("src/app/auth"),
    ];

    for (const sourceFile of sourceFiles) {
      const content = readFileSync(sourceFile, "utf-8");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    }
  });
});
