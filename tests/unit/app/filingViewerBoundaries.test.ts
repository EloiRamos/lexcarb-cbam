import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const VIEW_FILE = "src/app/components/FilingOutputViewer.tsx";

describe("Filing viewer boundaries", () => {
  it("keeps database credentials and connections out of the component", () => {
    const source = readFileSync(VIEW_FILE, "utf-8");

    expect(source).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|from ["'](?:@supabase\/supabase-js|[^"']*\/persistence\/[^"']*)["']/);
  });

  it("uses the application API without direct browser storage writes", () => {
    const source = readFileSync(VIEW_FILE, "utf-8");

    expect(source).toContain("useApi");
    expect(source).not.toMatch(/(?:localStorage|sessionStorage)\.setItem/);
  });

  it("blocks route/hash/storage and advisory/compliance/scoring terms in filing viewer", () => {
    const source = readFileSync(VIEW_FILE, "utf-8");

    expect(source).not.toContain("window.location.hash");
    expect(source).not.toContain("hashchange");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("window.history");
    expect(source).not.toContain("break-all");

    const blockedLanguage = [
      "compliant",
      "non-compliant",
      "invalid",
      "approved",
      "rejected",
      "recommended",
      "score",
      "rating",
    ];

    const presentBlockedLanguage = blockedLanguage.filter((term) =>
      source.toLowerCase().includes(term)
    );

    expect(presentBlockedLanguage).toEqual([]);
  });

  it("keeps the filing viewer export and omits the withdrawn counter", () => {
    const source = readFileSync(VIEW_FILE, "utf-8");

    expect(source).toContain("export function FilingOutputViewer");
    expect(source).not.toContain("createSubmissionStatusCompletenessCounter");
    expect(source).not.toContain("FilingSubmissionStatusInput");
  });
});
