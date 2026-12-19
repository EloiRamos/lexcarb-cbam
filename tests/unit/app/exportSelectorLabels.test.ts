import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const EXPORT_PANEL_PATH = resolve(
  __dirname,
  "../../../src/app/components/ExportPanel.tsx",
);
const HEADER_PATH = resolve(
  __dirname,
  "../../../src/app/components/layout/Header.tsx",
);

function readSource(p: string): string {
  return readFileSync(p, "utf-8");
}

describe("Export selector labels", () => {
  it("uses buildArtifactLabel for filing output options", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('buildArtifactLabel(r, "filing_id")');
  });

  it("uses buildArtifactLabel for audit package options", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('buildArtifactLabel(r, "package_id")');
  });

  it("buildArtifactLabel uses demo_context_id when available", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('record["demo_context_id"]');
  });

  it("buildArtifactLabel uses insert_seq when available", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('record["insert_seq"]');
  });

  it("buildArtifactLabel falls back to created_at", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('record["created_at"]');
  });

  it("preserves filing_id as select option value", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    const filingOptionMatch = source.match(
      /filingOutputs\.map\([^)]+\)[\s\S]*?value: String\(r\["filing_id"\]\)/,
    );
    expect(filingOptionMatch).not.toBeNull();
  });

  it("preserves package_id as select option value", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    const auditOptionMatch = source.match(
      /auditPackages\.map\([^)]+\)[\s\S]*?value: String\(r\["package_id"\]\)/,
    );
    expect(auditOptionMatch).not.toBeNull();
  });

  it("uses local source selector containment class for mobile", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toContain('className: "exp-source-select"');
    expect(source).toContain(".exp-source-select");
  });

  it("forces source selectors to single-column stack on mobile", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    expect(source).toMatch(/@media \(max-width: 767px\)[\s\S]*\.exp-source-grid[\s\S]*grid-template-columns:\s*1fr/);
  });
});

describe("Header mobile layout overlap prevention", () => {
  it("header buttons have flex-shrink: 0 via lc-header-btn class", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toContain(".lc-header-btn");
    expect(source).toContain("flex-shrink: 0");
  });

  it("Demo Reset button has lc-header-btn class", () => {
    const source = readSource(HEADER_PATH);
    const demoResetMatches = source.match(
      /createElement\('button',\s*\{[\s\S]*?className:\s*'lc-header-btn'[\s\S]*?onClick:\s*onDemoReset/,
    );
    expect(demoResetMatches).not.toBeNull();
  });

  it("Theme toggle button has lc-header-btn class", () => {
    const source = readSource(HEADER_PATH);
    const themeMatches = source.match(
      /createElement\('button',\s*\{[\s\S]*?className:\s*'lc-header-btn'[\s\S]*?onClick:\s*onToggleTheme/,
    );
    expect(themeMatches).not.toBeNull();
  });

  it("Sign out button has lc-header-btn class", () => {
    const source = readSource(HEADER_PATH);
    const signOutMatches = source.match(
      /createElement\('button',\s*\{[\s\S]*?className:\s*'lc-header-btn'[\s\S]*?onClick:\s*onSignOut/,
    );
    expect(signOutMatches).not.toBeNull();
  });

  it("header-right uses flex-wrap on mobile", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toContain("flex-wrap: wrap");
  });

  it("header-right uses justify-content: flex-start on mobile for stacked layout", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toContain("justify-content: flex-start");
  });

  it("header-left uses flex: 0 0 100% on mobile for full-width row", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toMatch(/\.lc-header-left\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });

  it("header-right uses flex: 0 0 100% on mobile for full-width row", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toMatch(/\.lc-header-right\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });

  it("header-spacer is hidden on mobile", () => {
    const source = readSource(HEADER_PATH);
    expect(source).toMatch(/\.lc-header-spacer\s*\{[^}]*display:\s*none/);
  });

  it("mobile action buttons avoid the removed full-width entity row", () => {
    const source = readSource(HEADER_PATH);
    expect(source).not.toMatch(/\.lc-header-right\s*>\s*:first-child\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });
});

describe("No prohibited language in modified files", () => {
  const FORBIDDEN = [
    "compliant",
    "verified",
    "validated",
    "audit-ready",
    "risk",
    "optimize",
    "recommendation",
    "accepted",
    "approved",
  ];

  it("ExportPanel has no prohibited terms", () => {
    const source = readSource(EXPORT_PANEL_PATH);
    for (const term of FORBIDDEN) {
      const regex = new RegExp(`\\b${term}\\b`, "i");
      expect(regex.test(source)).toBe(false);
    }
  });

  it("Header has no prohibited terms", () => {
    const source = readSource(HEADER_PATH);
    for (const term of FORBIDDEN) {
      const regex = new RegExp(`\\b${term}\\b`, "i");
      expect(regex.test(source)).toBe(false);
    }
  });
});
