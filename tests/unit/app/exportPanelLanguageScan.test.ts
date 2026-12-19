import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const FORBIDDEN_TERMS = [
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

const EXPORT_PANEL_PATH = resolve(
  __dirname,
  "../../../src/app/components/ExportPanel.tsx",
);

function readExportPanelSource(): string {
  return readFileSync(EXPORT_PANEL_PATH, "utf-8");
}

function findForbiddenTerms(source: string): string[] {
  const found: string[] = [];
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, "i");
    if (regex.test(source)) {
      found.push(term);
    }
  }
  return found;
}

describe("ExportPanel prohibited language scan", () => {
  it("contains no forbidden terms in ExportPanel source", () => {
    const source = readExportPanelSource();
    const found = findForbiddenTerms(source);
    expect(found).toEqual([]);
  });

  it("forbidden terms list covers all required terms", () => {
    expect(FORBIDDEN_TERMS).toContain("compliant");
    expect(FORBIDDEN_TERMS).toContain("verified");
    expect(FORBIDDEN_TERMS).toContain("validated");
    expect(FORBIDDEN_TERMS).toContain("audit-ready");
    expect(FORBIDDEN_TERMS).toContain("risk");
    expect(FORBIDDEN_TERMS).toContain("optimize");
    expect(FORBIDDEN_TERMS).toContain("recommendation");
    expect(FORBIDDEN_TERMS).toContain("accepted");
    expect(FORBIDDEN_TERMS).toContain("approved");
  });
});

describe("ExportPanel allowed language presence", () => {
  it("contains allowed terms: download, package, source, reference", () => {
    const source = readExportPanelSource();
    expect(source.toLowerCase()).toContain("download");
    expect(source.toLowerCase()).toContain("package");
    expect(source.toLowerCase()).toContain("source");
    expect(source.toLowerCase()).toContain("reference");
  });
});

describe("ExportPanel ZIP download uses authenticated API", () => {
  it("does not contain raw fetch('/api/export/zip') call", () => {
    const source = readExportPanelSource();
    expect(source).not.toContain("fetch(`/api/export/zip");
    expect(source).not.toContain("fetch('/api/export/zip");
    expect(source).not.toContain('fetch("/api/export/zip');
  });

  it("uses api.downloadExportZip for ZIP download", () => {
    const source = readExportPanelSource();
    expect(source).toContain("api.downloadExportZip");
  });
});

describe("downloadState allowed language presence", () => {
  it("contains allowed term: generated", () => {
    const statePath = resolve(
      __dirname,
      "../../../src/app/utils/downloadState.ts",
    );
    const source = readFileSync(statePath, "utf-8");
    expect(source.toLowerCase()).toContain("generated");
  });
});

describe("AuditPackageViewer prohibited language scan", () => {
  it("contains no forbidden terms in AuditPackageViewer source", () => {
    const auditPath = resolve(
      __dirname,
      "../../../src/app/components/AuditPackageViewer.tsx",
    );
    const source = readFileSync(auditPath, "utf-8");
    const found = findForbiddenTerms(source);
    expect(found).toEqual([]);
  });
});

describe("formatDisplayLabel prohibited language scan", () => {
  it("contains no forbidden terms in formatDisplayLabel source", () => {
    const labelPath = resolve(
      __dirname,
      "../../../src/app/utils/formatDisplayLabel.ts",
    );
    const source = readFileSync(labelPath, "utf-8");
    const found = findForbiddenTerms(source);
    expect(found).toEqual([]);
  });
});

describe("downloadState prohibited language scan", () => {
  it("contains no forbidden terms in downloadState source", () => {
    const statePath = resolve(
      __dirname,
      "../../../src/app/utils/downloadState.ts",
    );
    const source = readFileSync(statePath, "utf-8");
    const found = findForbiddenTerms(source);
    expect(found).toEqual([]);
  });
});
