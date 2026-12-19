import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const VIEW_FILE = "src/app/components/ExportPanel.tsx";

describe("Export panel boundaries", () => {
  it("keeps database credentials and connections out of the component", () => {
    const source = readFileSync(VIEW_FILE, "utf-8");

    expect(source).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|from ["'](?:@supabase\/supabase-js|[^"']*\/persistence\/[^"']*)["']/);
  });
});
