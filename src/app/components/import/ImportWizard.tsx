import React, { useState, useCallback, useEffect } from "react";
import { FileUploader } from "./FileUploader.js";
import { DataTablePreview } from "./DataTablePreview.js";
import { ColumnMapper } from "./ColumnMapper.js";
import { JsonPreviewPanel } from "./JsonPreviewPanel.js";
import { ConfirmationPanel } from "./ConfirmationPanel.js";
import { JsonArtifactConfirmation } from "./JsonArtifactConfirmation.js";
import type { ArtifactType } from "./JsonArtifactConfirmation.js";
import { TabularBatchConfirmation } from "./TabularBatchConfirmation.js";
import type { TabularImportBatch, BatchArtifactLink } from "./tabularImportTypes.js";
import { BatchArtifactBridge } from "./BatchArtifactBridge.js";
import { loadFixture } from "./loadFixture.js";
import { DemoImportWorkspacePanel } from "./DemoImportWorkspacePanel.js";
import { MetadataRow } from "../MetadataRow.js";
import { useMappingProfile } from "../../hooks/useMappingProfile.js";
import { autoAlignHeaders, normalizeColumnMapping, structuralCompletenessCount } from "./ColumnMapper.js";
import type { ParsedCsv } from "../../utils/parseCsv.js";
import type { ColumnMapping } from "./ColumnMapper.js";
import {
  importFilingOutputJson,
  importAuditEvidencePackageJson,
  importCombinedJson,
} from "../../../import/index.js";
import type { ImportResult, CombinedImport } from "../../../import/index.js";
import type { FilingOutput } from "../../../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../../../entities/AuditEvidencePackage.js";
import {
  migrateOldKeys,
  getWorkspace,
  saveArtifactToWorkspace,
  selectArtifact,
  deselectArtifact,
  clearWorkspace,
} from "./demoImportStorage.js";
import type { DemoImportWorkspace, DemoImportWorkspaceArtifact } from "./demoImportStorage.js";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

const RESPONSIVE_CSS = `
.iw-flow-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}
.iw-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.iw-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.iw-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.iw-skeleton {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.iw-confirm-mobile {
  display: none;
}
.iw-confirm-mobile-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e5e7eb;
}
.iw-confirm-mobile-label {
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6b7280;
}
.iw-confirm-mobile-value {
  font-family: "JetBrains Mono", monospace;
  font-size: 12px;
  color: #111827;
  overflow-wrap: anywhere;
  word-break: normal;
}
.iw-confirm-mobile-badge {
  display: inline-block;
  width: fit-content;
  border: 1px solid #d1d5db;
  padding: 3px 8px;
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: #4b5563;
}
@media (max-width: 767px) {
  .iw-flow-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .iw-grid-2,
  .iw-grid-3,
  .iw-layout,
  .iw-skeleton {
    grid-template-columns: 1fr !important;
  }
  .iw-confirm-desktop {
    display: none;
  }
  .iw-confirm-mobile {
    display: block;
  }
}
@media (max-width: 1023px) and (min-width: 768px) {
  .iw-grid-3,
  .iw-skeleton {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}
`;

let tabularSequence = 0;

function nextTabularBatchId(): string {
  tabularSequence += 1;
  return `DEMO-TABULAR-${String(tabularSequence).padStart(3, "0")}`;
}

const FO_FIELDS = [
  "calculation_run_id",
  "computed_values",
  "created_at",
  "declaration_id",
  "eu_reference_as_of_date",
  "eu_reference_dataset_id",
  "filing_id",
  "integrity_hash",
  "reporting_period_end",
  "reporting_period_start",
  "superseded_at",
  "supersedes_record_id",
] as const;

const AEP_FIELDS = [
  "assumption_ids",
  "authorization_records",
  "calculation_run_id",
  "created_at",
  "decision_log_entries",
  "emissions_data_record_ids",
  "filing_output_id",
  "integrity_hash",
  "methodology_ids",
  "override_justifications",
  "package_id",
] as const;

function detectArtifactType(parsed: unknown): ArtifactType | null {
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;

  const fo = obj["filing_output"];
  const aep = obj["audit_evidence_package"];
  if (
    fo !== null && typeof fo === "object" && !Array.isArray(fo) &&
    aep !== null && typeof aep === "object" && !Array.isArray(aep)
  ) {
    return "Combined";
  }

  if (FO_FIELDS.every(f => f in obj)) return "FilingOutput";
  if (AEP_FIELDS.every(f => f in obj)) return "AuditEvidencePackage";

  return null;
}

function getImportIds(result: ImportResult<unknown>, type: ArtifactType): { filingId: string | null; packageId: string | null } {
  if (!result.ok) return { filingId: null, packageId: null };
  switch (type) {
    case "FilingOutput":
      return { filingId: (result.artifact as FilingOutput).filing_id, packageId: null };
    case "AuditEvidencePackage":
      return { filingId: null, packageId: (result.artifact as AuditEvidencePackage).package_id };
    case "Combined": {
      const c = result.artifact as CombinedImport;
      return { filingId: c.filing_output.filing_id, packageId: c.audit_evidence_package.package_id };
    }
  }
}

const S = {
  container: {
    fontFamily: typography.fontFamily.sans,
    padding: spacing[0] as string,
    maxWidth: "100%",
    width: "100%",
    minWidth: 0,
  } as React.CSSProperties,
  header: {
    fontSize: "26px",
    fontWeight: 600,
    color: colors.ink,
    fontFamily: typography.fontFamily.sans,
    marginBottom: "10px",
    letterSpacing: "-0.02em",
    lineHeight: "1.12",
  } as React.CSSProperties,
  meta: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkMute,
    marginBottom: spacing[5] as string,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
  layout: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: spacing[4] as string,
    marginBottom: spacing[3] as string,
    minWidth: 0,
  } as React.CSSProperties,
  skeletonGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: spacing[4] as string,
    marginBottom: spacing[3] as string,
    minWidth: 0,
  } as React.CSSProperties,
  placeholder: {
    minHeight: "132px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
  status: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    marginTop: spacing[2] as string,
    color: colors.inkSoft,
    overflowWrap: "break-word",
    wordBreak: "normal",
  } as React.CSSProperties,
  indicator: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing[3] as string,
    padding: `${spacing[1]} ${spacing[2]}`,
    border: `1px solid ${colors.line}`,
    display: "inline-flex",
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
  } as React.CSSProperties,
  profileBadge: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    marginLeft: spacing[2] as string,
    color: colors.inkFaint,
  } as React.CSSProperties,
  note: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkMute,
    marginTop: spacing[2] as string,
  } as React.CSSProperties,
  pre: {
    background: colors.paper3,
    padding: spacing[3] as string,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    overflow: "auto",
    maxHeight: "320px",
    whiteSpace: "pre-wrap" as const,
    overflowWrap: "anywhere",
    wordBreak: "normal" as const,
    borderRadius: borderRadius.sm,
    border: `1px solid ${colors.line}`,
    color: colors.ink,
  } as React.CSSProperties,
  resetBtn: {
    border: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.paper2,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    marginTop: spacing[4] as string,
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
    appearance: "none",
    WebkitAppearance: "none",
    outline: "none",
    minWidth: 0,
  } as React.CSSProperties,
  separationSignal: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    padding: "3px 8px",
    border: `1px solid ${colors.line}`,
    background: colors.paper2,
    borderRadius: "999px",
  } as React.CSSProperties,
  importBtn: {
    border: `1px solid ${colors.lineStrong}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.ink,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    marginTop: spacing[3] as string,
    borderRadius: borderRadius.sm,
    color: colors.textInverse,
  } as React.CSSProperties,
  errorBox: {
    background: colors.paper3,
    padding: spacing[3] as string,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    borderRadius: borderRadius.sm,
    border: `1px solid ${colors.line}`,
    color: colors.inkSoft,
  } as React.CSSProperties,
  errorCode: {
    fontSize: typography.fontSize.xs,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    color: colors.inkFaint,
    marginBottom: spacing[1] as string,
  } as React.CSSProperties,
  detectionError: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.inkSoft,
    marginBottom: spacing[1] as string,
  } as React.CSSProperties,
  detectionErrorSub: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
  } as React.CSSProperties,
  workspaceSection: {
    marginBottom: spacing[4] as string,
  } as React.CSSProperties,
};

function getSelectedWorkspaceId(
  workspace: DemoImportWorkspace | null,
): string | null {
  if (!workspace || !workspace.selectedWorkspaceId) return null;
  return workspace.selectedWorkspaceId;
}

export function ImportWizard(): React.ReactElement {
  const [data, setData] = useState<ParsedCsv | null>(null);
  const [jsonText, setJsonText] = useState<string | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [detectedType, setDetectedType] = useState<ArtifactType | null>(null);
  const [importResult, setImportResult] = useState<ImportResult<unknown> | null>(null);
  const [workspace, setWorkspace] = useState<DemoImportWorkspace | null>(null);
  const [tabularBatch, setTabularBatch] = useState<TabularImportBatch | null>(null);
  const [batchArtifactLink, setBatchArtifactLink] = useState<BatchArtifactLink | null>(null);
  const { saveMapping, clearMapping, hasProfile } = useMappingProfile(data?.headers ?? []);

  useEffect(() => {
    migrateOldKeys();
    const ws = getWorkspace();
    if (!ws) return;
    setWorkspace(ws);
    if (ws.selectedWorkspaceId) {
      const selected = ws.artifacts.find(a => a.workspaceId === ws.selectedWorkspaceId);
      if (selected) {
        setJsonText(selected.jsonText);
        setSourceFileName(selected.sourceFileName);
        setDetectedType(selected.artifactType);
        setImportResult(selected.importResult);
      }
    }
  }, []);

  const handleJsonLoaded = useCallback((text: string, fileName: string) => {
    let detected: ArtifactType | null = null;
    try {
      const parsed = JSON.parse(text);
      detected = detectArtifactType(parsed);
    } catch {
      detected = null;
    }
    setJsonText(text);
    setSourceFileName(fileName);
    setDetectedType(detected);
    setImportResult(null);
    setData(null);
    setMapping({});
    setTabularBatch(null);
  }, []);

  const handleParsed = useCallback((parsed: ParsedCsv, fileName: string) => {
    setData(parsed);
    setSourceFileName(fileName);
    const saved = localStorage.getItem(`lexcarb_mapping_profile_${parsed.headers.map(h => h.toLowerCase().trim()).sort().join("|")}`);
    if (saved) {
      try {
        const profile = JSON.parse(saved) as { mapping: ColumnMapping };
        setMapping(normalizeColumnMapping(profile.mapping));
      } catch {
        setMapping(autoAlignHeaders(parsed.headers));
      }
    } else {
      setMapping(autoAlignHeaders(parsed.headers));
    }
    setTabularBatch(null);
  }, []);

  const handleConfirmBatch = useCallback(() => {
    if (!data || !sourceFileName) return;
    const batchId = nextTabularBatchId();
    const sourceFormat = sourceFileName.toLowerCase().endsWith(".xlsx") ? "XLSX" as const : "CSV" as const;
    const normalizedMapping = normalizeColumnMapping(mapping);
    const batch: TabularImportBatch = {
      batchId,
      sourceFileName,
      sourceFormat,
      rowCount: data.rows.length,
      mappedFields: data.headers.map((h, i) => ({
        sourceColumn: h,
        targetField: normalizedMapping[i] ?? null,
      })),
      rows: data.rows.map(row => {
        const record: Record<string, string> = {};
        data.headers.forEach((h, j) => {
          record[h] = row[j] ?? "";
        });
        return record;
      }),
    };
    setTabularBatch(batch);
    saveMapping(normalizedMapping);
  }, [data, sourceFileName, mapping, saveMapping]);

  const handleImportJson = useCallback(() => {
    if (!jsonText || !detectedType) return;
    let result: ImportResult<unknown>;
    switch (detectedType) {
      case "FilingOutput":
        result = importFilingOutputJson(jsonText);
        break;
      case "AuditEvidencePackage":
        result = importAuditEvidencePackageJson(jsonText);
        break;
      case "Combined":
        result = importCombinedJson(jsonText);
        break;
    }
    setImportResult(result);
    if (result.ok) {
      const primaryIds = getImportIds(result, detectedType);
      const updatedWorkspace = saveArtifactToWorkspace(
        detectedType,
        sourceFileName!,
        primaryIds,
        jsonText,
        result,
      );
      setWorkspace(updatedWorkspace);
    }
  }, [jsonText, detectedType, sourceFileName]);

  const handleLoadFixture = useCallback(async (
    fixtureType: "FilingOutput" | "AuditEvidencePackage" | "Combined",
    fixturePath: string,
    fixtureLabel: string,
  ): Promise<string | null> => {
    try {
      const text = await loadFixture(fixturePath);
      const parsed = JSON.parse(text);
      const detected = detectArtifactType(parsed);
      if (!detected) return null;
      let result: ImportResult<unknown>;
      switch (detected) {
        case "FilingOutput":
          result = importFilingOutputJson(text);
          break;
        case "AuditEvidencePackage":
          result = importAuditEvidencePackageJson(text);
          break;
        case "Combined":
          result = importCombinedJson(text);
          break;
      }
      if (!result.ok) return null;
      const primaryIds = getImportIds(result, detected);
      const updatedWorkspace = saveArtifactToWorkspace(
        detected,
        fixtureLabel,
        primaryIds,
        text,
        result,
      );
      setWorkspace(updatedWorkspace);
      const newArtifact = updatedWorkspace.artifacts[updatedWorkspace.artifacts.length - 1];
      return newArtifact ? `Loaded: ${newArtifact.workspaceId} (${detected})` : null;
    } catch {
      return null;
    }
  }, []);

  const handleAttachBatch = useCallback((workspaceId: string, artifactType: "FilingOutput" | "AuditEvidencePackage" | "Combined") => {
    if (!tabularBatch) return;
    const updatedWorkspace = selectArtifact(workspaceId);
    setWorkspace(updatedWorkspace);
    setBatchArtifactLink({
      batchId: tabularBatch.batchId,
      workspaceId,
      artifactType,
    });
  }, [tabularBatch]);

  const handleReset = useCallback(() => {
    clearMapping();
    const updatedWorkspace = deselectArtifact();
    setWorkspace(updatedWorkspace);
    setData(null);
    setJsonText(null);
    setMapping({});
    setTabularBatch(null);
    setBatchArtifactLink(null);
    setSourceFileName(null);
    setDetectedType(null);
    setImportResult(null);
  }, [clearMapping]);

  const handleSelectArtifact = useCallback((artifact: DemoImportWorkspaceArtifact) => {
    const updatedWorkspace = selectArtifact(artifact.workspaceId);
    setWorkspace(updatedWorkspace);
    setJsonText(artifact.jsonText);
    setSourceFileName(artifact.sourceFileName);
    setDetectedType(artifact.artifactType);
    setImportResult(artifact.importResult);
    setData(null);
    setMapping({});
    setTabularBatch(null);
  }, []);

  const handleClearWorkspace = useCallback(() => {
    clearWorkspace();
    setWorkspace(null);
    setData(null);
    setJsonText(null);
    setMapping({});
    setTabularBatch(null);
    setBatchArtifactLink(null);
    setSourceFileName(null);
    setDetectedType(null);
    setImportResult(null);
  }, []);

  const completeness = structuralCompletenessCount(mapping);

  const importSucceeded = importResult !== null && importResult.ok === true;
  const importFailed = importResult !== null && importResult.ok === false;

  const selectedId = getSelectedWorkspaceId(workspace);
  const hasWorkspaceArtifacts = workspace !== null && workspace.artifacts.length > 0;

  const metaText = jsonText
    ? "Import JSON artifacts into the local demo workspace"
    : "Import tabular source records from CSV or XLSX files";

  return React.createElement("div", { style: S.container },
    React.createElement("style", null, RESPONSIVE_CSS),
    React.createElement("div", { style: S.header }, "IMPORT FLOW"),
    React.createElement("div", { style: S.note }, "Accepted format: JSON export artifacts generated by LexCarb."),
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: spacing[3], marginBottom: spacing[5] } as React.CSSProperties, className: "iw-flow-meta" },
      React.createElement("span", { style: S.separationSignal }, "INPUT"),
      React.createElement("span", { style: S.meta }, metaText),
    ),
    React.createElement(SectionAny, { title: "DATA SOURCE" },
      React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: spacing[3] } as React.CSSProperties, className: "iw-grid-2" },
        React.createElement(MetadataRow, { label: "SOURCE TYPE", value: "ERP EXPORT FILE" }),
        React.createElement(MetadataRow, { label: "SOURCE FORMAT", value: "CSV / XLSX" }),
        React.createElement(MetadataRow, { label: "IMPORT METHOD", value: "FILE INGESTION (DETERMINISTIC)" }),
        React.createElement(MetadataRow, { label: "ORIGIN SYSTEM", value: "EXTERNAL (NOT MODIFIED)" }),
      ),
    ),
    React.createElement(SectionAny, { title: "SYSTEM FLOW" },
      React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: spacing[3] } as React.CSSProperties, className: "iw-grid-3" },
        React.createElement(MetadataRow, { label: "INPUT", value: "ERP EXPORT FILE" }),
        React.createElement(MetadataRow, { label: "PROCESSING", value: "LEXCARB CALCULATION ENGINE" }),
        React.createElement(MetadataRow, { label: "OUTPUT", value: "CBAM FILING PACKAGE" }),
      ),
    ),
    hasWorkspaceArtifacts && !data && !jsonText && React.createElement("div", { style: S.workspaceSection },
      React.createElement(DemoImportWorkspacePanel, {
        workspace: workspace!,
        onSelectArtifact: handleSelectArtifact,
        onClearWorkspace: handleClearWorkspace,
        linkedBatchId: batchArtifactLink?.batchId,
      }),
    ),
    !data && !jsonText && React.createElement(FileUploader, { onParsed: handleParsed, onJsonLoaded: handleJsonLoaded }),
    !data && !jsonText && React.createElement("div", { style: S.skeletonGrid, className: "iw-skeleton" },
      React.createElement(SectionAny, { title: "DATA PREVIEW", style: { marginBottom: 0 } }, React.createElement("div", { style: S.placeholder }, "No records available")),
      React.createElement(SectionAny, { title: "FIELD MAPPING", style: { marginBottom: 0 } }, React.createElement("div", { style: S.placeholder }, "No records available")),
      React.createElement(SectionAny, { title: "JSON PREVIEW", style: { marginBottom: 0 } }, React.createElement("div", { style: S.placeholder }, "No records available")),
    ),
    !data && !jsonText && React.createElement(SectionAny, { title: "CONFIRM" }, React.createElement("div", { style: S.placeholder }, "No records available")),
    jsonText && !data && !importSucceeded && React.createElement("div", null,
      detectedType && React.createElement("div", { style: S.indicator }, `Detected: ${detectedType}`),
      !detectedType && React.createElement("div", null,
        React.createElement("div", { style: S.detectionError }, "Could not identify artifact type"),
        React.createElement("div", { style: S.detectionErrorSub }, "The JSON structure does not match FilingOutput, AuditEvidencePackage, or Combined format"),
      ),
      React.createElement("div", { style: S.skeletonGrid, className: "iw-skeleton" },
        React.createElement(SectionAny, { title: "DATA PREVIEW", style: { marginBottom: 0 } }, React.createElement("div", { style: S.placeholder }, "No records available")),
        React.createElement(SectionAny, { title: "FIELD MAPPING", style: { marginBottom: 0 } }, React.createElement("div", { style: S.placeholder }, "No records available")),
      ),
      React.createElement(SectionAny, { title: "JSON PREVIEW", style: { minWidth: 0 } },
        React.createElement("pre", { style: S.pre }, jsonText),
      ),
      importFailed && importResult && React.createElement(SectionAny, { title: "CONFIRM", style: { minWidth: 0 } },
        React.createElement("div", { style: S.errorBox },
          React.createElement("div", { style: S.errorCode }, importResult.error.code),
          React.createElement("div", null, importResult.error.message),
        ),
      ),
      detectedType && !importResult && React.createElement("div", null,
        React.createElement("button", { style: S.importBtn, onClick: handleImportJson }, "Import Artifact"),
      ),
      !detectedType && !importResult && React.createElement(SectionAny, { title: "CONFIRM" }, React.createElement("div", { style: S.placeholder }, "No records available")),
      React.createElement("button", { style: S.resetBtn, onClick: handleReset }, "Upload New File"),
    ),
    jsonText && !data && importSucceeded && detectedType && React.createElement("div", null,
      React.createElement("div", { className: "iw-confirm-desktop" },
        React.createElement(JsonArtifactConfirmation, {
          workspaceId: selectedId,
          artifactType: detectedType,
          filingId: getImportIds(importResult, detectedType).filingId,
          packageId: getImportIds(importResult, detectedType).packageId,
          sourceFileName: sourceFileName || "",
        }),
      ),
      React.createElement("div", { className: "iw-confirm-mobile" },
        React.createElement(SectionAny, { title: "JSON ARTIFACT CONFIRMATION", style: { minWidth: 0 } },
          React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
            selectedId !== null && React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Workspace ID"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, selectedId),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Artifact Type"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, detectedType),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Import Status"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, "Imported"),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Source File"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, sourceFileName || ""),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Storage Scope"),
              React.createElement("span", { className: "iw-confirm-mobile-badge" }, "LOCAL DEMO ONLY"),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Persistence"),
              React.createElement("span", { className: "iw-confirm-mobile-badge" }, "BROWSER LOCAL"),
            ),
            React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Authority"),
              React.createElement("span", { className: "iw-confirm-mobile-badge" }, "NONE"),
            ),
            getImportIds(importResult, detectedType).filingId !== null && React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Filing Output ID"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, getImportIds(importResult, detectedType).filingId),
            ),
            getImportIds(importResult, detectedType).packageId !== null && React.createElement("div", { className: "iw-confirm-mobile-row" },
              React.createElement("span", { className: "iw-confirm-mobile-label" }, "Audit Evidence Package ID"),
              React.createElement("span", { className: "iw-confirm-mobile-value" }, getImportIds(importResult, detectedType).packageId),
            ),
          ),
        ),
      ),
      hasWorkspaceArtifacts && React.createElement("div", { style: S.workspaceSection },
        React.createElement(DemoImportWorkspacePanel, {
          workspace: workspace!,
          onSelectArtifact: handleSelectArtifact,
          onClearWorkspace: handleClearWorkspace,
          linkedBatchId: batchArtifactLink?.batchId,
        }),
      ),
      React.createElement("button", { style: S.resetBtn, onClick: handleReset }, "Upload New File"),
    ),
    data && !tabularBatch && React.createElement("div", null,
      React.createElement("div", { style: S.indicator },
        `${completeness.filled}/${completeness.total} fields assigned`,
        hasProfile && React.createElement("span", { style: S.profileBadge }, "(profile loaded)"),
      ),
      React.createElement("div", { style: S.layout, className: "iw-layout" },
        React.createElement(DataTablePreview, { data, mapping }),
        React.createElement(ColumnMapper, { headers: data.headers, mapping, onMappingChange: setMapping }),
      ),
      React.createElement(JsonPreviewPanel, { data }),
      React.createElement(ConfirmationPanel, { rowCount: data.rows.length, onConfirm: handleConfirmBatch }),
      React.createElement("button", { style: S.resetBtn, onClick: handleReset }, "Upload New File"),
    ),
    data && tabularBatch && React.createElement("div", null,
      React.createElement(TabularBatchConfirmation, { batch: tabularBatch }),
      React.createElement(BatchArtifactBridge, {
        batch: tabularBatch,
        workspace,
        batchArtifactLink,
        onLoadFixture: handleLoadFixture,
        onAttach: handleAttachBatch,
      }),
      hasWorkspaceArtifacts && React.createElement("div", { style: S.workspaceSection },
        React.createElement(DemoImportWorkspacePanel, {
          workspace: workspace!,
          onSelectArtifact: handleSelectArtifact,
          onClearWorkspace: handleClearWorkspace,
          linkedBatchId: batchArtifactLink?.batchId,
        }),
      ),
      React.createElement("button", { style: S.resetBtn, onClick: handleReset }, "Upload New File"),
    ),
  );
}
