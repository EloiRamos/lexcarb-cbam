import React, { useState, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import type { FilingOutput } from "../../entities/FilingOutput.js";
import type { AuditEvidencePackage } from "../../entities/AuditEvidencePackage.js";
import { buildDeterministicZip } from "../../export/exportZip.js";
import {
  exportFilingOutputCsv,
  exportAuditPackageCsv,
  exportCombinedCsvZip,
} from "../../export/exportCsv.js";
import {
  exportFilingOutputPdf,
  exportAuditPackagePdf,
  exportCombinedPdf,
} from "../../export/exportPdf.js";
import {
  exportFilingOutputXlsx,
  exportAuditPackageXlsx,
  exportCombinedXlsx,
} from "../../export/exportXlsx.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";
import {
  INITIAL_DOWNLOAD_STATUS,
  makeUnavailableStatus,
  makeDownloadingStatus,
  makeSuccessStatus,
  makeFailedStatus,
  type DownloadStatus,
} from "../utils/downloadState.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type ArtifactKind = "all" | "export_package" | "filing_output" | "audit_package";
type MobileScreenMode = "list" | "detail";

type ListStateSnapshot = {
  readonly listQuery: string;
  readonly listKindFilter: ArtifactKind;
  readonly listChunkSize: number;
  readonly listPage: number;
  readonly listScrollTop: number;
  readonly visibleCount: number;
  readonly selectedFilingId: string;
  readonly selectedAuditId: string;
  readonly lastSelectedArtifactSelectionKey: string | null;
};

type ExportArtifactEntry = {
  readonly kind: Exclude<ArtifactKind, "all">;
  readonly identity: string;
  readonly rawId: string;
  readonly sourceIndex: number;
  readonly createdAt: string;
  readonly traceSource: string;
  readonly calculationRunId: string;
  readonly selectionKey: string;
  readonly record: Record<string, unknown> | null;
};

const CHUNK_OPTIONS = [10, 25, 50] as const;
const EXPORT_LIST_ROUTE = "#export/list";
const EXPORT_DETAIL_ROUTE_PREFIX = "#export/detail/";
const TABLET_SPLIT_MIN_WIDTH = 880;

const TOKEN_WRAP: React.CSSProperties = {
  whiteSpace: "normal" as const,
  overflowWrap: "anywhere",
  wordBreak: "break-word" as const,
  hyphens: "none" as const,
};

const TOKEN_WRAP_NARROW: React.CSSProperties = {
  whiteSpace: "normal" as const,
  overflowWrap: "break-word",
  wordBreak: "break-word" as const,
  hyphens: "none" as const,
};

const LABEL: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  letterSpacing: typography.letterSpacing.wider,
  color: colors.inkFaint,
  fontWeight: typography.fontWeight.medium,
  lineHeight: 1.35,
  whiteSpace: "normal" as const,
  overflowWrap: "normal",
  wordBreak: "normal",
};

const VALUE: React.CSSProperties = {
  fontSize: typography.fontSize.base,
  fontFamily: typography.fontFamily.mono,
  color: colors.ink,
  lineHeight: 1.45,
  fontVariantNumeric: "tabular-nums",
  ...TOKEN_WRAP,
};

const TRACE_REF: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  color: colors.inkMute,
  background: colors.paper3,
  padding: "1px 6px",
  borderRadius: borderRadius.sm,
  display: "inline-flex",
  alignItems: "center",
  lineHeight: 1.4,
  minWidth: 0,
  maxWidth: "100%",
  ...TOKEN_WRAP,
};

const ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
};

const SELECT: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  padding: "0 28px 0 11px",
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.ink,
  background: colors.paper,
  borderRadius: borderRadius.md,
  width: "100%",
  height: "36px",
  appearance: "none",
  WebkitAppearance: "none",
  backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 5l3 3 3-3' fill='none' stroke='%236B7280' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 9px center",
  boxSizing: "border-box" as const,
  cursor: "pointer",
  outline: "none",
};

const BTN: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  padding: "6px 12px",
  background: colors.paper2,
  fontFamily: typography.fontFamily.mono,
  cursor: "pointer",
  fontSize: typography.fontSize.xs,
  letterSpacing: typography.letterSpacing.widest,
  textTransform: "uppercase" as const,
  color: colors.inkMute,
  borderRadius: borderRadius.sm,
  minHeight: "36px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  appearance: "none",
  WebkitAppearance: "none",
  outline: "none",
};

const BTN_PRIMARY: React.CSSProperties = {
  ...BTN,
  border: `1px solid ${colors.ink}`,
  background: colors.ink,
  color: colors.paper,
  fontWeight: 600,
  padding: "9px 16px",
  minHeight: "40px",
  fontSize: "13px",
};

const CONTAINER: React.CSSProperties = {
  maxWidth: "100%",
  width: "100%",
  minWidth: 0,
};

const SCREEN_HEAD: React.CSSProperties = {
  display: "grid",
  alignItems: "start",
  marginBottom: spacing[6],
  paddingBottom: spacing[4],
  borderBottom: `1px solid ${colors.line}`,
};

const EYEBROW: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  textTransform: "uppercase" as const,
  letterSpacing: "0.18em",
  color: colors.inkMute,
  fontWeight: 600,
  marginBottom: spacing[2],
  display: "flex",
  alignItems: "center",
  gap: spacing[2],
};

const EYEBROW_NUM: React.CSSProperties = {
  background: colors.paper2,
  border: `1px solid ${colors.lineStrong}`,
  padding: "3px 8px",
  borderRadius: borderRadius.sm,
  color: colors.inkSoft,
  fontFamily: typography.fontFamily.mono,
  fontWeight: 500,
};

const SCREEN_TITLE: React.CSSProperties = {
  fontSize: "var(--exp-title-size, 26px)",
  lineHeight: "1.12",
  fontWeight: 600,
  letterSpacing: typography.letterSpacing.tight,
  margin: 0,
  color: colors.ink,
  fontFamily: typography.fontFamily.sans,
};

const META: React.CSSProperties = {
  textAlign: "var(--exp-meta-align, right)" as React.CSSProperties["textAlign"],
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  lineHeight: 1.5,
  minWidth: 0,
  ...TOKEN_WRAP,
};

const SEPARATION_SIGNAL: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  color: colors.inkFaint,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
  padding: "3px 8px",
  border: `1px solid ${colors.line}`,
  background: colors.paper2,
  borderRadius: "999px",
};

const SOURCE_GRID: React.CSSProperties = {
  display: "grid",
  gap: spacing[3],
};

const STATUS_BOX: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.xs,
  lineHeight: 1.4,
  color: colors.inkMute,
  padding: `${spacing[2]} ${spacing[3]}`,
  background: colors.paper3,
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
  marginTop: spacing[2],
  ...TOKEN_WRAP,
};

const AVAILABILITY_TAG: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  letterSpacing: typography.letterSpacing.widest,
  textTransform: "uppercase" as const,
  color: colors.inkFaint,
};

const FILE_ITEM: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  lineHeight: 1.45,
  color: colors.inkSoft,
  padding: `${spacing[1]} 0`,
  borderBottom: `1px solid ${colors.line}`,
  minWidth: 0,
  ...TOKEN_WRAP_NARROW,
};

const FILTER_BAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.55fr) minmax(190px, 1fr) minmax(170px, 1fr)",
  gap: spacing[2],
  alignItems: "end",
};

const SMALL_BTN: React.CSSProperties = {
  ...BTN,
  padding: "5px 10px",
  minHeight: "34px",
};

const PAGE_TEXT: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  ...TOKEN_WRAP,
};

const SUMMARY_LIST: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
};

const SUMMARY_ROW: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.md,
  padding: `${spacing[2]} ${spacing[3]}`,
  background: colors.paper,
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gap: spacing[2],
  alignItems: "start",
  minWidth: 0,
};

const SUMMARY_ROW_ACTIVE: React.CSSProperties = {
  border: `1px solid ${colors.ink}`,
  background: colors.paper2,
};

const SUMMARY_TITLE: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  lineHeight: 1.45,
  color: colors.ink,
  minWidth: 0,
  ...TOKEN_WRAP,
};

const SUMMARY_META: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
  lineHeight: 1.35,
  marginTop: "3px",
  ...TOKEN_WRAP,
};

const SURFACE_FRAME: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.md,
  background: colors.paper,
  minWidth: 0,
};

const SURFACE_HEAD: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
  flexWrap: "wrap" as const,
  padding: `${spacing[2]} ${spacing[3]}`,
  borderBottom: `1px solid ${colors.line}`,
};

const SURFACE_BODY: React.CSSProperties = {
  padding: spacing[2],
  minWidth: 0,
};

const PAGE_CONTROLS: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
  marginTop: spacing[3],
  flexWrap: "wrap" as const,
};

const MASTER_DETAIL_SPLIT: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(360px, 43%) minmax(0, 1fr)",
  gap: spacing[4],
  alignItems: "stretch",
  minWidth: 0,
};

const SPLIT_PANEL: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
};

const SPLIT_PANEL_BODY: React.CSSProperties = {
  padding: spacing[3],
  minWidth: 0,
};

const MOBILE_SCREEN: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper,
  minWidth: 0,
  padding: spacing[3],
};

const DETAIL_GRID: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: spacing[2],
};

const PACKAGE_LABEL = "LexCarb Export Package";
const PACKAGE_FILENAME = "lexcarb_export_package.zip";
const PACKAGE_FILES = [
  "audit_evidence_package.json",
  "combined.json",
  "filing_output.json",
] as const;

const EXPORT_RESPONSIVE_CSS = `
.exp-screen-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 20px;
  --exp-title-size: 26px;
  --exp-meta-align: right;
}
.exp-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.exp-source-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.exp-action-row {
  align-items: center;
}
.exp-action-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  min-width: 0;
}
.exp-source-select {
  min-width: 0;
  max-width: 100%;
}
.exp-reference-wrap {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}
.exp-reference-token {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: normal;
  hyphens: none;
}
.exp-summary-row button {
  min-height: 34px;
}
.exp-summary-row {
  min-height: 66px;
}
.exp-filter-grid > div {
  min-width: 0;
}
.exp-filter-grid .exp-filter-label {
  white-space: normal;
  overflow-wrap: break-word;
  word-break: break-word;
}
@media (max-width: 1023px) {
  .exp-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .exp-filter-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
  }
  .exp-filter-grid > :last-child {
    grid-column: 1 / -1;
  }
}
@media (max-width: 767px) {
  .exp-screen-head {
    grid-template-columns: 1fr;
    gap: 8px;
    --exp-title-size: 22px;
    --exp-meta-align: left;
  }
  .exp-summary-grid,
  .exp-source-grid,
  .exp-detail-grid {
    grid-template-columns: 1fr !important;
  }
  .exp-action-row {
    align-items: flex-start;
  }
  .exp-primary-download {
    width: 100%;
    max-width: 100%;
    white-space: normal;
    line-height: 1.25;
    text-wrap: balance;
    letter-spacing: 0.08em !important;
    padding: 9px 12px !important;
    min-height: 40px;
  }
  .exp-action-group {
    gap: 8px;
  }
  .exp-action-group-label {
    flex: 0 0 100%;
  }
  .exp-secondary-action {
    letter-spacing: 0.08em !important;
    font-size: 11px !important;
    padding: 6px 8px !important;
    min-height: 38px;
    white-space: normal;
  }
  .exp-summary-row {
    grid-template-columns: 1fr;
    min-height: 72px;
  }
  .exp-summary-row button {
    width: 100%;
    min-height: 38px;
  }
}
`;

const SOURCE_REFRESH_RETRY_DELAY_MS = 180;

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function parseExportRoute(hashValue: string): {
  readonly screen: MobileScreenMode;
  readonly selectedArtifactIdentity: string | null;
} {
  if (hashValue.startsWith(EXPORT_DETAIL_ROUTE_PREFIX)) {
    const rawIdentity = hashValue.slice(EXPORT_DETAIL_ROUTE_PREFIX.length);
    const artifactIdentity = decodeURIComponent(rawIdentity);
    if (artifactIdentity) {
      return { screen: "detail", selectedArtifactIdentity: artifactIdentity };
    }
  }
  return { screen: "list", selectedArtifactIdentity: null };
}

function buildExportDetailRoute(artifactIdentity: string): string {
  return `${EXPORT_DETAIL_ROUTE_PREFIX}${encodeURIComponent(artifactIdentity)}`;
}

function compactIdentifier(value: string): string {
  const normalized = String(value ?? "");
  if (normalized.length <= 18) {
    return normalized;
  }
  return `${normalized.slice(0, 8)}...${normalized.slice(-4)}`;
}

function extractDateLabel(value: string): string {
  const normalized = String(value ?? "");
  if (!normalized) {
    return "";
  }
  const isoLike = normalized.match(/^\d{4}-\d{2}-\d{2}/);
  if (isoLike) {
    return isoLike[0];
  }
  return normalized.slice(0, 10);
}

function extractTraceLabel(value: string): string {
  const normalized = String(value ?? "").replace(/\s+/g, "").replace(/[:]/g, "");
  if (!normalized) {
    return "";
  }
  return normalized.slice(0, 6);
}

function buildDeterministicDisplayLabel(input: {
  readonly id: string;
  readonly sourceIndex: number;
  readonly createdAt?: string;
  readonly traceSource?: string;
  readonly entryPrefix?: string;
}): string {
  const compactId = compactIdentifier(input.id);
  const createdLabel = extractDateLabel(input.createdAt ?? "");
  const traceLabel = extractTraceLabel(input.traceSource ?? "");
  const entryPrefix = input.entryPrefix ?? "Entry";
  const entryOrdinal = String(input.sourceIndex + 1).padStart(2, "0");
  const parts = [compactId];

  if (createdLabel) {
    parts.push(createdLabel);
  }
  if (traceLabel) {
    parts.push(`Trace ${traceLabel}`);
  }

  parts.push(`${entryPrefix} ${entryOrdinal}`);
  return parts.join(" · ");
}

function includesQuery(values: readonly unknown[], query: string): boolean {
  if (!query) {
    return true;
  }
  const lowered = query.toLowerCase();
  return values.some((value) => String(value ?? "").toLowerCase().includes(lowered));
}

function resolveChunk<T>(rows: readonly T[], chunkSize: number, page: number): {
  readonly pageRows: readonly T[];
  readonly pageCount: number;
  readonly safePage: number;
} {
  const pageCount = Math.max(1, Math.ceil(rows.length / chunkSize));
  const safePage = Math.max(0, Math.min(page, pageCount - 1));
  const start = safePage * chunkSize;
  const end = start + chunkSize;
  return {
    pageRows: rows.slice(start, end),
    pageCount,
    safePage,
  };
}

function buildArtifactSelectionKey(
  kind: Exclude<ArtifactKind, "all">,
  identity: string,
  createdAt: string,
  traceSource: string,
  sourceIndex: number,
): string {
  return `${kind}::${identity}::${createdAt}::${traceSource}::${sourceIndex}`;
}

function buildArtifactLabel(record: Record<string, unknown>, idKey: string): string {
  const id = String(record[idKey] ?? "");
  const demoCtx = record["demo_context_id"] ? String(record["demo_context_id"]) : "";
  const insertSeq = record["insert_seq"] != null ? String(record["insert_seq"]) : "";
  const createdAt = record["created_at"] ? String(record["created_at"]) : "";

  if (demoCtx || insertSeq) {
    const parts = [id];
    if (demoCtx) parts.push(demoCtx);
    if (insertSeq) parts.push(`seq ${insertSeq}`);
    return parts.join(" · ");
  }

  if (createdAt) {
    return `${id} · created ${createdAt}`;
  }

  return id;
}

function buildExportEntries(
  filingOutputs: readonly Record<string, unknown>[],
  auditPackages: readonly Record<string, unknown>[],
): readonly ExportArtifactEntry[] {
  const entries: ExportArtifactEntry[] = [
    {
      kind: "export_package",
      identity: "export-package",
      rawId: PACKAGE_FILENAME,
      sourceIndex: 0,
      createdAt: "",
      traceSource: "filing_output+audit_package",
      calculationRunId: "",
      selectionKey: buildArtifactSelectionKey("export_package", "export-package", "", "filing_output+audit_package", 0),
      record: null,
    },
  ];

  filingOutputs.forEach((record, sourceIndex) => {
    const rawId = String(record["filing_id"] ?? "");
    const createdAt = String(record["created_at"] ?? "");
    const calculationRunId = String(record["calculation_run_id"] ?? "");
    const identity = `filing_output:${rawId}`;
    entries.push({
      kind: "filing_output",
      identity,
      rawId,
      sourceIndex,
      createdAt,
      traceSource: `calculation_run:${calculationRunId}`,
      calculationRunId,
      selectionKey: buildArtifactSelectionKey("filing_output", identity, createdAt, calculationRunId, sourceIndex),
      record,
    });
  });

  auditPackages.forEach((record, sourceIndex) => {
    const rawId = String(record["package_id"] ?? "");
    const createdAt = String(record["created_at"] ?? "");
    const calculationRunId = String(record["calculation_run_id"] ?? "");
    const identity = `audit_package:${rawId}`;
    entries.push({
      kind: "audit_package",
      identity,
      rawId,
      sourceIndex,
      createdAt,
      traceSource: `calculation_run:${calculationRunId}`,
      calculationRunId,
      selectionKey: buildArtifactSelectionKey("audit_package", identity, createdAt, calculationRunId, sourceIndex),
      record,
    });
  });

  return entries;
}

function downloadBlob(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadZipBlob(filename: string, content: Uint8Array): void {
  const blob = new Blob([Uint8Array.from(content)], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPdfBlob(filename: string, content: Uint8Array): void {
  const blob = new Blob([Uint8Array.from(content)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadXlsxBlob(filename: string, content: Uint8Array): void {
  const blob = new Blob([Uint8Array.from(content)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function btnHoverProps(): {
  onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => void;
} {
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = colors.paper3;
      e.currentTarget.style.color = colors.ink;
    },
    onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = colors.paper2;
      e.currentTarget.style.color = colors.inkMute;
    },
  };
}

function btnPrimaryHoverProps(): {
  onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => void;
} {
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = colors.inkSoft;
      e.currentTarget.style.color = colors.paper;
    },
    onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = colors.ink;
      e.currentTarget.style.color = colors.paper;
    },
  };
}

function renderChunkControls(
  keyPrefix: string,
  chunkSize: number,
  onChunkSizeChange: (value: number) => void,
): React.ReactElement {
  return React.createElement(
    "div",
    { style: { display: "flex", alignItems: "center", gap: spacing[2], flexWrap: "wrap" } },
    React.createElement("span", { style: PAGE_TEXT }, "Rows"),
    React.createElement(
      "div",
      { style: { display: "flex", alignItems: "center", gap: spacing[1] } },
      ...CHUNK_OPTIONS.map((value) => React.createElement(
        "button",
        {
          key: `${keyPrefix}-${value}`,
          type: "button",
          style: {
            ...SMALL_BTN,
            border: value === chunkSize ? `1px solid ${colors.ink}` : SMALL_BTN.border,
            color: value === chunkSize ? colors.ink : SMALL_BTN.color,
          },
          onClick: () => onChunkSizeChange(value),
          "aria-label": `${keyPrefix}/chunk/${value}`,
        },
        String(value),
      )),
    ),
  );
}

export function ExportPanel(): React.ReactElement {
  const api = useApi();
  const [selectedFilingId, setSelectedFilingId] = useState("");
  const [selectedAuditId, setSelectedAuditId] = useState("");
  const [filingOutputs, setFilingOutputs] = useState<readonly Record<string, unknown>[]>([]);
  const [auditPackages, setAuditPackages] = useState<readonly Record<string, unknown>[]>([]);
  const [downloadStatus, setDownloadStatus] = useState<DownloadStatus>(INITIAL_DOWNLOAD_STATUS);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [listQuery, setListQuery] = useState("");
  const [listKindFilter, setListKindFilter] = useState<ArtifactKind>("all");
  const [listChunkSize, setListChunkSize] = useState<number>(25);
  const [listPage, setListPage] = useState(0);

  const [selectedArtifactIdentity, setSelectedArtifactIdentity] = useState<string | null>(null);
  const [selectedArtifactSelectionKey, setSelectedArtifactSelectionKey] = useState<string | null>(null);
  const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>("list");
  const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({
    listQuery: "",
    listKindFilter: "all",
    listChunkSize: 25,
    listPage: 0,
    listScrollTop: 0,
    visibleCount: 0,
    selectedFilingId: "",
    selectedAuditId: "",
    lastSelectedArtifactSelectionKey: null,
  });
  const [detailRawExpanded, setDetailRawExpanded] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return 1024;
    }
    return window.innerWidth;
  });

  const listSurfaceRef = useRef<HTMLDivElement | null>(null);
  const pendingListRestoreRef = useRef(false);

  const fetchCollections = useCallback(async () => {
    setSourceSyncState((prev) => (prev === "ready" ? prev : "loading"));

    const loadCollections = async (): Promise<void> => {
      const [nextFilings, nextAudits] = await Promise.all([
        api.getAllFilings(),
        api.getAllAuditPackages(),
      ]);
      setFilingOutputs(Array.isArray(nextFilings) ? nextFilings : []);
      setAuditPackages(Array.isArray(nextAudits) ? nextAudits : []);
      setSourceSyncState("ready");
    };

    try {
      await loadCollections();
    } catch {
      try {
        await sleep(SOURCE_REFRESH_RETRY_DELAY_MS);
        await loadCollections();
      } catch {
        setSourceSyncState("error");
      }
    }
  }, [api]);

  useEffect(() => {
    void fetchCollections();
  }, [fetchCollections]);

  useEffect(() => {
    const onFilingCreated = () => { void fetchCollections(); };
    const onAuditCreated = () => { void fetchCollections(); };
    const onRuntimeStateUpdated = () => { void fetchCollections(); };
    window.addEventListener("filing-output-created", onFilingCreated);
    window.addEventListener("audit-package-created", onAuditCreated);
    window.addEventListener("demo-runtime-state-updated", onRuntimeStateUpdated);
    return () => {
      window.removeEventListener("filing-output-created", onFilingCreated);
      window.removeEventListener("audit-package-created", onAuditCreated);
      window.removeEventListener("demo-runtime-state-updated", onRuntimeStateUpdated);
    };
  }, [fetchCollections]);

  useEffect(() => {
    setListPage(0);
  }, [listQuery, listKindFilter, listChunkSize]);

  const isMobileViewport = viewportWidth <= 767;
  const isTabletViewport = viewportWidth >= 768 && viewportWidth <= 1023;
  const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH);

  const setExportRouteHash = useCallback((nextHash: string) => {
    if (typeof window === "undefined") {
      return;
    }
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const applyRoute = () => {
      const parsed = parseExportRoute(window.location.hash || "");
      setMobileScreenMode(parsed.screen);
      setSelectedArtifactIdentity(parsed.selectedArtifactIdentity);
    };
    applyRoute();
    window.addEventListener("hashchange", applyRoute);
    return () => {
      window.removeEventListener("hashchange", applyRoute);
    };
  }, []);

  const exportEntries = buildExportEntries(filingOutputs, auditPackages);

  const duplicateIdentityCounts = exportEntries.reduce<Record<string, number>>((acc, entry) => {
    const nextCount = (acc[entry.identity] ?? 0) + 1;
    return {
      ...acc,
      [entry.identity]: nextCount,
    };
  }, {});

  const filteredEntries = exportEntries.filter((entry) => {
    if (listKindFilter !== "all" && entry.kind !== listKindFilter) {
      return false;
    }
    return includesQuery([
      entry.kind,
      entry.identity,
      entry.rawId,
      entry.createdAt,
      entry.traceSource,
      entry.calculationRunId,
    ], listQuery);
  });

  const listChunk = resolveChunk(filteredEntries, listChunkSize, listPage);

  useEffect(() => {
    if (listChunk.safePage !== listPage) {
      setListPage(listChunk.safePage);
    }
  }, [listChunk.safePage, listPage]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (isSplitView) {
      if (selectedArtifactIdentity) {
        setExportRouteHash(buildExportDetailRoute(selectedArtifactIdentity));
      } else {
        setExportRouteHash(EXPORT_LIST_ROUTE);
      }
      return;
    }
    if (mobileScreenMode === "detail" && selectedArtifactIdentity) {
      setExportRouteHash(buildExportDetailRoute(selectedArtifactIdentity));
    } else {
      setExportRouteHash(EXPORT_LIST_ROUTE);
    }
  }, [isSplitView, mobileScreenMode, selectedArtifactIdentity, setExportRouteHash]);

  useEffect(() => {
    if (!selectedArtifactIdentity) {
      setSelectedArtifactSelectionKey(null);
      return;
    }

    const matchingById = exportEntries
      .filter((entry) => entry.identity === selectedArtifactIdentity);

    if (matchingById.length === 0) {
      setSelectedArtifactIdentity(null);
      setSelectedArtifactSelectionKey(null);
      setMobileScreenMode("list");
      return;
    }

    if (selectedArtifactSelectionKey) {
      const hasCurrentSelection = matchingById.some((entry) => entry.selectionKey === selectedArtifactSelectionKey);
      if (hasCurrentSelection) {
        return;
      }
    }

    setSelectedArtifactSelectionKey(matchingById[0]?.selectionKey ?? null);
  }, [exportEntries, selectedArtifactIdentity, selectedArtifactSelectionKey]);

  useEffect(() => {
    if (isSplitView) {
      return;
    }
    if (mobileScreenMode === "detail" && !selectedArtifactIdentity) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedArtifactIdentity]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedArtifactSelectionKey]);

  const restoreListSnapshot = useCallback(() => {
    setListQuery(listStateSnapshot.listQuery);
    setListKindFilter(listStateSnapshot.listKindFilter);
    setListChunkSize(listStateSnapshot.listChunkSize);
    setListPage(listStateSnapshot.listPage);
    setSelectedFilingId(listStateSnapshot.selectedFilingId);
    setSelectedAuditId(listStateSnapshot.selectedAuditId);
  }, [listStateSnapshot]);

  useLayoutEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!pendingListRestoreRef.current) {
      return;
    }
    if (mobileScreenMode !== "list" || isSplitView) {
      return;
    }
    pendingListRestoreRef.current = false;

    window.scrollTo({ top: listStateSnapshot.listScrollTop, behavior: "auto" });

    const selectedTrigger = listStateSnapshot.lastSelectedArtifactSelectionKey
      ? listSurfaceRef.current?.querySelector<HTMLButtonElement>(
        `[data-artifact-trigger-key="${listStateSnapshot.lastSelectedArtifactSelectionKey}"]`,
      )
      : null;

    if (selectedTrigger) {
      selectedTrigger.focus();
      return;
    }

    listSurfaceRef.current?.focus();
  }, [isSplitView, listStateSnapshot, mobileScreenMode]);

  const selectedArtifactByKey = selectedArtifactSelectionKey
    ? exportEntries.find((entry) => entry.selectionKey === selectedArtifactSelectionKey) ?? null
    : null;

  const selectedArtifact = selectedArtifactByKey
    ?? (selectedArtifactIdentity
      ? exportEntries.find((entry) => entry.identity === selectedArtifactIdentity) ?? null
      : null);

  const hasNoData = filingOutputs.length === 0 && auditPackages.length === 0;
  const exportInputCount = filingOutputs.length + auditPackages.length;
  const selectedFiling = filingOutputs.find(r => r["filing_id"] === selectedFilingId) ?? null;
  const selectedAudit = auditPackages.find(r => r["package_id"] === selectedAuditId) ?? null;
  const selectedCalculationId = selectedFiling ? String(selectedFiling["calculation_run_id"] ?? "") : "";
  const hasFiling = !!selectedFiling;
  const hasAudit = !!selectedAudit;
  const lastFiling = filingOutputs.length > 0 ? filingOutputs[filingOutputs.length - 1] : null;
  const lastAudit = auditPackages.length > 0 ? auditPackages[auditPackages.length - 1] : null;

  const selectedArtifactDisplayLabel = selectedArtifact
    ? buildDeterministicDisplayLabel({
      id: selectedArtifact.rawId || selectedArtifact.identity,
      sourceIndex: selectedArtifact.sourceIndex,
      createdAt: selectedArtifact.createdAt,
      traceSource: selectedArtifact.traceSource,
      entryPrefix: "Entry",
    })
    : "";

  const handleSelectArtifact = (entry: ExportArtifactEntry) => {
    if (!isSplitView) {
      const listScrollTop = typeof window === "undefined" ? 0 : window.scrollY;
      setListStateSnapshot({
        listQuery,
        listKindFilter,
        listChunkSize,
        listPage: listChunk.safePage,
        listScrollTop,
        visibleCount: filteredEntries.length,
        selectedFilingId,
        selectedAuditId,
        lastSelectedArtifactSelectionKey: entry.selectionKey,
      });
    }

    setSelectedArtifactIdentity(entry.identity);
    setSelectedArtifactSelectionKey(entry.selectionKey);

    if (entry.kind === "filing_output") {
      setSelectedFilingId(entry.rawId);
    }
    if (entry.kind === "audit_package") {
      setSelectedAuditId(entry.rawId);
    }

    if (isSplitView) {
      setExportRouteHash(buildExportDetailRoute(entry.identity));
      return;
    }

    setMobileScreenMode("detail");
    setExportRouteHash(buildExportDetailRoute(entry.identity));
  };

  const handleBackToList = () => {
    restoreListSnapshot();
    setMobileScreenMode("list");
    setExportRouteHash(EXPORT_LIST_ROUTE);
    pendingListRestoreRef.current = true;
  };

  const handleExportFilingJson = useCallback(() => {
    const fo = filingOutputs.find(r => r["filing_id"] === selectedFilingId);
    if (!fo) {
      setDownloadStatus(makeUnavailableStatus("Filing JSON", "Source required: filing output"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Filing JSON"));
    try {
      downloadBlob("filing_output.json", JSON.stringify(fo, null, 2), "application/json");
      setDownloadStatus(makeSuccessStatus("Filing JSON"));
    } catch {
      setDownloadStatus(makeFailedStatus("Filing JSON"));
    }
  }, [selectedFilingId, filingOutputs]);

  const handleExportAuditJson = useCallback(() => {
    const aep = auditPackages.find(r => r["package_id"] === selectedAuditId);
    if (!aep) {
      setDownloadStatus(makeUnavailableStatus("Audit JSON", "Source required: audit package"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Audit JSON"));
    try {
      downloadBlob("audit_evidence_package.json", JSON.stringify(aep, null, 2), "application/json");
      setDownloadStatus(makeSuccessStatus("Audit JSON"));
    } catch {
      setDownloadStatus(makeFailedStatus("Audit JSON"));
    }
  }, [selectedAuditId, auditPackages]);

  const downloadCombined = async (
    format: string,
    render: (filing: FilingOutput, audit: AuditEvidencePackage) => void,
  ): Promise<void> => {
    if (!selectedFiling || !selectedAudit) {
      setDownloadStatus(makeUnavailableStatus(format, "Source required: filing output, audit package"));
      return;
    }
    const filing = selectedFiling as unknown as FilingOutput;
    const audit = selectedAudit as unknown as AuditEvidencePackage;
    setDownloadStatus(makeDownloadingStatus(format));
    try {
      await api.runExport({ filing_output: selectedFiling, audit_package: selectedAudit });
      render(filing, audit);
      setDownloadStatus(makeSuccessStatus(format));
    } catch {
      setDownloadStatus(makeFailedStatus(format));
    }
  };

  const handleExportCombined = () => {
    void downloadCombined("Combined JSON", (filing, audit) => {
      downloadBlob("combined.json", JSON.stringify({ filing_output: filing, audit_evidence_package: audit }, null, 2), "application/json");
    });
  };

  const handleExportZip = useCallback(async () => {
    const fo = filingOutputs.find(r => r["filing_id"] === selectedFilingId);
    const aep = auditPackages.find(r => r["package_id"] === selectedAuditId);
    if (!fo || !aep) {
      setDownloadStatus(makeUnavailableStatus(PACKAGE_LABEL, "Source required: filing output, audit package"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus(PACKAGE_LABEL));
    try {
      const blob = await api.downloadExportZip(String(fo["filing_id"]), String(aep["package_id"]));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = PACKAGE_FILENAME;
      a.click();
      URL.revokeObjectURL(url);
      setDownloadStatus(makeSuccessStatus(PACKAGE_LABEL));
    } catch {
      setDownloadStatus(makeFailedStatus(PACKAGE_LABEL));
    }
  }, [selectedFilingId, selectedAuditId, filingOutputs, auditPackages, api]);

  const handleExportFilingCsv = useCallback(() => {
    const fo = filingOutputs.find(r => r["filing_id"] === selectedFilingId);
    if (!fo) {
      setDownloadStatus(makeUnavailableStatus("Filing CSV", "Source required: filing output"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Filing CSV"));
    try {
      downloadBlob("filing_output.csv", exportFilingOutputCsv(fo as any), "text/csv");
      setDownloadStatus(makeSuccessStatus("Filing CSV"));
    } catch {
      setDownloadStatus(makeFailedStatus("Filing CSV"));
    }
  }, [selectedFilingId, filingOutputs]);

  const handleExportAuditCsv = useCallback(() => {
    const aep = auditPackages.find(r => r["package_id"] === selectedAuditId);
    if (!aep) {
      setDownloadStatus(makeUnavailableStatus("Audit CSV", "Source required: audit package"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Audit CSV"));
    try {
      downloadZipBlob("audit_evidence_package_csv.zip", buildDeterministicZip(exportAuditPackageCsv(aep as any)));
      setDownloadStatus(makeSuccessStatus("Audit CSV"));
    } catch {
      setDownloadStatus(makeFailedStatus("Audit CSV"));
    }
  }, [selectedAuditId, auditPackages]);

  const handleExportCombinedCsv = () => {
    void downloadCombined("Combined CSV", (filing, audit) => {
      downloadZipBlob("lexcarb_csv_export.zip", exportCombinedCsvZip(filing, audit));
    });
  };

  const handleExportFilingPdf = useCallback(() => {
    const fo = filingOutputs.find(r => r["filing_id"] === selectedFilingId);
    if (!fo) {
      setDownloadStatus(makeUnavailableStatus("Filing PDF", "Source required: filing output"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Filing PDF"));
    try {
      downloadPdfBlob("filing_output.pdf", exportFilingOutputPdf(fo as any));
      setDownloadStatus(makeSuccessStatus("Filing PDF"));
    } catch {
      setDownloadStatus(makeFailedStatus("Filing PDF"));
    }
  }, [selectedFilingId, filingOutputs]);

  const handleExportAuditPdf = useCallback(() => {
    const aep = auditPackages.find(r => r["package_id"] === selectedAuditId);
    if (!aep) {
      setDownloadStatus(makeUnavailableStatus("Audit PDF", "Source required: audit package"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Audit PDF"));
    try {
      downloadPdfBlob("audit_evidence_package.pdf", exportAuditPackagePdf(aep as any));
      setDownloadStatus(makeSuccessStatus("Audit PDF"));
    } catch {
      setDownloadStatus(makeFailedStatus("Audit PDF"));
    }
  }, [selectedAuditId, auditPackages]);

  const handleExportCombinedPdf = () => {
    void downloadCombined("Combined PDF", (filing, audit) => {
      downloadPdfBlob("lexcarb_combined.pdf", exportCombinedPdf(filing, audit));
    });
  };

  const handleExportFilingXlsx = useCallback(() => {
    const fo = filingOutputs.find(r => r["filing_id"] === selectedFilingId);
    if (!fo) {
      setDownloadStatus(makeUnavailableStatus("Filing XLSX", "Source required: filing output"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Filing XLSX"));
    try {
      downloadXlsxBlob("filing_output.xlsx", exportFilingOutputXlsx(fo as any));
      setDownloadStatus(makeSuccessStatus("Filing XLSX"));
    } catch {
      setDownloadStatus(makeFailedStatus("Filing XLSX"));
    }
  }, [selectedFilingId, filingOutputs]);

  const handleExportAuditXlsx = useCallback(() => {
    const aep = auditPackages.find(r => r["package_id"] === selectedAuditId);
    if (!aep) {
      setDownloadStatus(makeUnavailableStatus("Audit XLSX", "Source required: audit package"));
      return;
    }
    setDownloadStatus(makeDownloadingStatus("Audit XLSX"));
    try {
      downloadXlsxBlob("audit_evidence_package.xlsx", exportAuditPackageXlsx(aep as any));
      setDownloadStatus(makeSuccessStatus("Audit XLSX"));
    } catch {
      setDownloadStatus(makeFailedStatus("Audit XLSX"));
    }
  }, [selectedAuditId, auditPackages]);

  const handleExportCombinedXlsx = () => {
    void downloadCombined("Combined XLSX", (filing, audit) => {
      downloadXlsxBlob("lexcarb_combined.xlsx", exportCombinedXlsx(filing, audit));
    });
  };

  const sourceRefsEl = React.createElement("div", { style: { marginTop: spacing[3] } },
    React.createElement("div", { style: LABEL }, "SOURCE REFERENCES"),
    React.createElement("div", { style: { marginTop: spacing[2] }, className: "exp-reference-wrap" },
      hasFiling
        ? React.createElement(React.Fragment, null,
          React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `FILING:${selectedFilingId}`),
          selectedCalculationId
            ? React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `CALCULATION:${selectedCalculationId}`)
            : null,
        )
        : React.createElement("span", { style: AVAILABILITY_TAG }, "FILING OUTPUT NOT SELECTED"),
      hasAudit
        ? React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `PACKAGE:${selectedAuditId}`)
        : React.createElement("span", { style: AVAILABILITY_TAG }, "AUDIT PACKAGE NOT SELECTED"),
    ),
  );

  const packageContentsEl = React.createElement(SectionAny, { title: "PACKAGE CONTENTS" },
    React.createElement("div", { style: { display: "flex", flexDirection: "column" as const } },
      ...PACKAGE_FILES.map((file, i) =>
        React.createElement("div", { key: i, style: FILE_ITEM }, file),
      ),
    ),
    React.createElement("div", { style: { ...LABEL, marginTop: spacing[2] } },
      `Ordered alphabetically • ${PACKAGE_FILES.length} files`,
    ),
  );

  const downloadStatusEl = downloadStatus.state !== "idle"
    ? React.createElement("div", { style: STATUS_BOX },
      React.createElement("span", { style: AVAILABILITY_TAG }, `STATUS:${downloadStatus.state.toUpperCase()}`),
      " ",
      downloadStatus.message,
      downloadStatus.state === "failed"
        ? React.createElement("span", { style: { marginLeft: spacing[2], color: colors.inkSoft } }, "- Retry by clicking action above")
        : null,
    )
    : null;

  const sourceSyncStatusEl = sourceSyncState === "error"
    ? React.createElement("div", { style: { ...STATUS_BOX, marginTop: spacing[2] } },
      React.createElement("span", { style: AVAILABILITY_TAG }, "STATUS:SOURCE_REFRESH_ERROR"),
      " Unable to refresh export sources. Retry by navigating tabs or using Reset Demo.",
    )
    : null;

  const sourceSelectionEl = React.createElement(SectionAny, { title: "SOURCE SELECTION" },
    React.createElement("div", { style: SOURCE_GRID, className: "exp-source-grid" },
      React.createElement("div", { style: ROW },
        React.createElement("div", { style: LABEL }, formatDisplayLabel("filing_output")),
        React.createElement("select", { style: SELECT, className: "exp-source-select", value: selectedFilingId, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedFilingId(e.target.value) },
          React.createElement("option", { value: "" }, "-- select --"),
          ...filingOutputs.map((r, i) => React.createElement("option", { key: i, value: String(r["filing_id"]) }, buildArtifactLabel(r, "filing_id"))),
        ),
      ),
      React.createElement("div", { style: ROW },
        React.createElement("div", { style: LABEL }, formatDisplayLabel("audit_package")),
        React.createElement("select", { style: SELECT, className: "exp-source-select", value: selectedAuditId, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedAuditId(e.target.value) },
          React.createElement("option", { value: "" }, "-- select --"),
          ...auditPackages.map((r, i) => React.createElement("option", { key: i, value: String(r["package_id"]) }, buildArtifactLabel(r, "package_id"))),
        ),
      ),
    ),
    sourceRefsEl,
  );

  const exportActionsEl = React.createElement(SectionAny, { title: "EXPORT ACTIONS" },
    hasNoData
      ? React.createElement(EmptyStatePanel, {
        text: "No records available",
        prompt: "INPUT REQUIRED →",
        style: { minHeight: "132px" },
      })
      : React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
        React.createElement("div", { style: { marginBottom: spacing[2] } as React.CSSProperties },
          React.createElement("button", { style: BTN_PRIMARY, className: "exp-primary-download", ...btnPrimaryHoverProps(), onClick: handleExportZip }, `Download ${PACKAGE_LABEL}`),
        ),
        React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const }, className: "exp-action-row exp-action-group" },
          React.createElement("span", { style: LABEL, className: "exp-action-group-label" }, "JSON"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportFilingJson }, "Filing JSON"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportAuditJson }, "Audit JSON"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportCombined }, "Combined JSON"),
        ),
        React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const }, className: "exp-action-row exp-action-group" },
          React.createElement("span", { style: LABEL, className: "exp-action-group-label" }, "CSV"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportFilingCsv }, "Filing CSV"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportAuditCsv }, "Audit CSV Package"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportCombinedCsv }, "Combined CSV Package"),
        ),
        React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const }, className: "exp-action-row exp-action-group" },
          React.createElement("span", { style: LABEL, className: "exp-action-group-label" }, "XLSX"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportFilingXlsx }, "Filing XLSX"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportAuditXlsx }, "Audit XLSX"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportCombinedXlsx }, "Combined XLSX"),
        ),
        React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const }, className: "exp-action-row exp-action-group" },
          React.createElement("span", { style: LABEL, className: "exp-action-group-label" }, "PDF"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportFilingPdf }, "Filing PDF"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportAuditPdf }, "Audit PDF"),
          React.createElement("button", { style: BTN, className: "exp-secondary-action", ...btnHoverProps(), onClick: handleExportCombinedPdf }, "Combined PDF"),
        ),
        downloadStatusEl,
      ),
  );

  const outputReferencesEl = React.createElement(SectionAny, { title: "OUTPUT REFERENCES" },
    lastFiling || lastAudit
      ? React.createElement("div", { className: "exp-reference-wrap" },
        lastFiling && React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `FILING:${String(lastFiling["filing_id"] ?? "")}`),
        lastFiling && String(lastFiling["calculation_run_id"] ?? "") !== "" && React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `CALCULATION:${String(lastFiling["calculation_run_id"] ?? "")}`),
        lastAudit && React.createElement("span", { style: TRACE_REF, className: "exp-reference-token" }, `PACKAGE:${String(lastAudit["package_id"] ?? "")}`),
      )
      : React.createElement(EmptyStatePanel, {
        text: "No records available",
        prompt: "INPUT REQUIRED →",
        style: { minHeight: "132px" },
      }),
  );

  const headerEl = React.createElement("header", { style: SCREEN_HEAD, className: "exp-screen-head" },
    React.createElement("div", null,
      React.createElement("div", { style: EYEBROW },
        React.createElement("span", { style: EYEBROW_NUM }, "07"),
        "Export",
      ),
      React.createElement("h1", { style: SCREEN_TITLE, className: "exp-title" }, "EXPORT PACKAGE"),
    ),
    React.createElement("div", { style: META, className: "exp-meta" },
      React.createElement("div", { style: SEPARATION_SIGNAL }, "OUTPUT"),
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Inputs: "),
        React.createElement("span", { style: { color: colors.ink } }, exportInputCount),
      ),
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Route: "),
        React.createElement("span", { style: { color: colors.ink } }, selectedArtifactIdentity ? buildExportDetailRoute(selectedArtifactIdentity) : EXPORT_LIST_ROUTE),
      ),
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Visible: "),
        React.createElement("span", { style: { color: colors.ink } }, filteredEntries.length),
      ),
    ),
  );

  const summaryRows = listChunk.pageRows.map((entry) => {
    const hasDuplicateIdentity = (duplicateIdentityCounts[entry.identity] ?? 0) > 1;
    const displayLabel = buildDeterministicDisplayLabel({
      id: entry.rawId || entry.identity,
      sourceIndex: entry.sourceIndex,
      createdAt: entry.createdAt,
      traceSource: entry.traceSource,
      entryPrefix: "Row",
    });
    const isActive = selectedArtifactSelectionKey === entry.selectionKey;

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: isActive ? { ...SUMMARY_ROW, ...SUMMARY_ROW_ACTIVE } : SUMMARY_ROW,
        className: "exp-summary-row",
        "data-artifact-identity": entry.identity,
      },
      React.createElement("div", null,
        React.createElement("div", { style: SUMMARY_TITLE }, hasDuplicateIdentity ? displayLabel : `${compactIdentifier(entry.rawId || entry.identity)} · ${extractDateLabel(entry.createdAt) || "NO-DATE"}`),
        React.createElement("div", { style: SUMMARY_META }, `RAW ID ${entry.rawId || entry.identity}`),
        React.createElement("div", { style: SUMMARY_META }, `CATEGORY ${entry.kind}`),
        React.createElement("div", { style: SUMMARY_META }, `TRACE ${entry.traceSource || "-"}`),
        React.createElement("div", { style: SUMMARY_META }, `TIMESTAMP ${entry.createdAt || "-"}`),
      ),
      React.createElement(
        "button",
        {
          type: "button",
          style: SMALL_BTN,
          onClick: () => handleSelectArtifact(entry),
          "aria-label": `open-detail-${entry.selectionKey}`,
          "data-artifact-trigger-key": entry.selectionKey,
        },
        "Open",
      ),
    );
  });

  const listSurface = React.createElement(
    "div",
    {
      id: "export-list-surface",
      style: SURFACE_FRAME,
      ref: listSurfaceRef,
      tabIndex: -1,
    },
    React.createElement("div", { style: SURFACE_HEAD },
      React.createElement("div", { style: LABEL }, "EXPORT SUMMARY ROWS"),
      React.createElement("div", { style: PAGE_TEXT }, `${filteredEntries.length} visible`),
    ),
    React.createElement("div", { style: SURFACE_BODY },
      React.createElement("div", { style: FILTER_BAR, className: "exp-filter-grid" },
        React.createElement("div", { style: ROW },
          React.createElement("div", { style: LABEL, className: "exp-filter-label" }, "LOCAL EXPORT SEARCH"),
          React.createElement("input", {
            style: {
              border: `1px solid ${colors.line}`,
              borderRadius: borderRadius.md,
              padding: "0 11px",
              height: "36px",
              fontFamily: typography.fontFamily.mono,
              fontSize: typography.fontSize.sm,
              color: colors.ink,
              background: colors.paper,
              minWidth: 0,
              outline: "none",
            },
            value: listQuery,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          }),
        ),
        React.createElement("div", { style: ROW },
          React.createElement("div", { style: LABEL, className: "exp-filter-label" }, "LOCAL CATEGORY FILTER"),
          React.createElement("select", {
            style: SELECT,
            value: listKindFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListKindFilter(e.target.value as ArtifactKind),
          },
          React.createElement("option", { value: "all" }, "ALL"),
          React.createElement("option", { value: "export_package" }, "EXPORT PACKAGE"),
          React.createElement("option", { value: "filing_output" }, "FILING OUTPUT"),
          React.createElement("option", { value: "audit_package" }, "AUDIT PACKAGE"),
          ),
        ),
        React.createElement("div", { style: ROW },
          React.createElement("div", { style: LABEL, className: "exp-filter-label" }, "LOCAL CHUNK SIZE"),
          renderChunkControls("export/list", listChunkSize, setListChunkSize),
        ),
      ),
      filteredEntries.length === 0
        ? React.createElement(EmptyStatePanel, {
          text: "No records available",
          prompt: "INPUT REQUIRED →",
          style: { minHeight: "132px" },
        })
        : React.createElement("div", { style: SUMMARY_LIST }, ...summaryRows),
      React.createElement("div", { style: PAGE_CONTROLS },
        React.createElement("div", { style: PAGE_TEXT }, `Page ${listChunk.safePage + 1}/${listChunk.pageCount}`),
        React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const } },
          React.createElement(
            "button",
            {
              type: "button",
              style: SMALL_BTN,
              disabled: listChunk.safePage <= 0,
              onClick: () => setListPage((page) => Math.max(0, page - 1)),
            },
            "Prev",
          ),
          React.createElement(
            "button",
            {
              type: "button",
              style: SMALL_BTN,
              disabled: listChunk.safePage >= listChunk.pageCount - 1,
              onClick: () => setListPage((page) => Math.min(listChunk.pageCount - 1, page + 1)),
            },
            "Next",
          ),
        ),
      ),
    ),
  );

  const detailMetadataRows = selectedArtifact && selectedArtifact.record
    ? Object.entries(selectedArtifact.record)
      .filter(([key]) => [
        "filing_id",
        "package_id",
        "calculation_run_id",
        "filing_output_id",
        "created_at",
        "integrity_hash",
        "supersedes_record_id",
        "superseded_at",
      ].includes(key))
      .map(([key, value]) => React.createElement("div", { key, style: ROW },
        React.createElement("div", { style: LABEL }, formatDisplayLabel(key)),
        React.createElement("div", { style: VALUE }, String(value ?? "")),
      ))
    : [];

  const detailSurface = selectedArtifact
    ? React.createElement(
      "div",
      { id: "export-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_HEAD },
        React.createElement("div", { style: { ...LABEL, minWidth: 0, flex: "1 1 auto", ...TOKEN_WRAP } }, `Selected ${selectedArtifactDisplayLabel}`),
        React.createElement("div", { style: PAGE_TEXT }, `RAW ID ${selectedArtifact.rawId || selectedArtifact.identity}`),
      ),
      React.createElement("div", { style: SURFACE_BODY },
        !isSplitView && React.createElement("button", { type: "button", style: BTN, onClick: handleBackToList }, "Back to List"),
        React.createElement("div", { style: SUMMARY_META }, `CATEGORY ${selectedArtifact.kind}`),
        React.createElement("div", { style: SUMMARY_META }, `ROUTE ${buildExportDetailRoute(selectedArtifact.identity)}`),
        React.createElement("div", { style: SUMMARY_META }, `VISIBLE COUNT ${filteredEntries.length}`),
        detailMetadataRows.length > 0
          ? React.createElement("div", { style: DETAIL_GRID, className: "exp-detail-grid" }, ...detailMetadataRows)
          : React.createElement("div", { style: SUMMARY_META }, "NO DENSE SOURCE RECORD FOR THIS SELECTION"),
        selectedArtifact.record && React.createElement("div", { style: { marginTop: spacing[2] } },
          React.createElement("button", {
            type: "button",
            style: SMALL_BTN,
            onClick: () => setDetailRawExpanded((value) => !value),
          }, detailRawExpanded ? "Hide Raw" : "Show Raw"),
          detailRawExpanded && React.createElement("pre", {
            style: {
              background: colors.paper3,
              padding: spacing[3],
              fontFamily: typography.fontFamily.mono,
              fontSize: typography.fontSize.sm,
              overflowX: "auto",
              whiteSpace: "pre-wrap" as const,
              ...TOKEN_WRAP,
              borderRadius: borderRadius.sm,
              border: `1px solid ${colors.line}`,
              marginTop: spacing[2],
            },
          }, JSON.stringify(selectedArtifact.record, null, 2)),
        ),
        React.createElement("div", { style: { marginTop: spacing[3], display: "flex", flexDirection: "column", gap: spacing[3], minWidth: 0 } },
          React.createElement(SectionAny, { title: "EXPORT PACKAGE" },
            React.createElement("div", { style: { display: "grid", gap: spacing[2] } as React.CSSProperties, className: "exp-summary-grid" },
              React.createElement("div", null,
                React.createElement("div", { style: LABEL }, "PACKAGE"),
                React.createElement("div", { style: VALUE }, PACKAGE_LABEL),
              ),
              React.createElement("div", null,
                React.createElement("div", { style: LABEL }, "FILENAME"),
                React.createElement("div", { style: VALUE }, PACKAGE_FILENAME),
              ),
              React.createElement("div", null,
                React.createElement("div", { style: LABEL }, "FORMAT"),
                React.createElement("div", { style: VALUE }, "XLSX / JSON / CSV / PDF / ZIP"),
              ),
            ),
          ),
          sourceSelectionEl,
          packageContentsEl,
          exportActionsEl,
          outputReferencesEl,
        ),
      ),
    )
    : React.createElement(
      "div",
      { id: "export-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_HEAD },
        React.createElement("div", { style: LABEL }, "DETAIL"),
      ),
      React.createElement("div", { style: SURFACE_BODY },
        React.createElement(EmptyStatePanel, {
          text: "Select an export artifact",
          prompt: "MASTER LIST →",
          style: { minHeight: "132px" },
        }),
      ),
    );

  const exportNavigationSurface = isSplitView
    ? React.createElement("div", { style: MASTER_DETAIL_SPLIT },
      React.createElement("div", { style: SPLIT_PANEL },
        React.createElement("div", { style: { ...LABEL, padding: `${spacing[2]} ${spacing[3]}`, borderBottom: `1px solid ${colors.line}` } }, "Master List"),
        React.createElement("div", { style: SPLIT_PANEL_BODY }, listSurface),
      ),
      React.createElement("div", { style: SPLIT_PANEL },
        React.createElement("div", { style: { ...LABEL, padding: `${spacing[2]} ${spacing[3]}`, borderBottom: `1px solid ${colors.line}` } }, "Detail"),
        React.createElement("div", { style: SPLIT_PANEL_BODY }, detailSurface),
      ),
    )
    : mobileScreenMode === "detail" && selectedArtifactIdentity
      ? React.createElement("div", { style: MOBILE_SCREEN }, detailSurface)
      : React.createElement("div", { style: MOBILE_SCREEN }, listSurface);

  return React.createElement("div", { style: CONTAINER },
    React.createElement("style", null, EXPORT_RESPONSIVE_CSS),
    headerEl,
    React.createElement(SectionAny, { title: "EXPORT NAVIGATION" },
      React.createElement("div", { style: { ...STATUS_BOX, marginTop: 0, marginBottom: spacing[2] } },
        `Route ${selectedArtifactIdentity ? buildExportDetailRoute(selectedArtifactIdentity) : EXPORT_LIST_ROUTE} · Visible ${filteredEntries.length} · Chunk ${listChunkSize}`,
      ),
      sourceSyncStatusEl,
      exportNavigationSurface,
    ),
  );
}
