import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type MobileScreenMode = "list" | "detail";
type ChunkSize = 10 | 25 | 50;

type FilingEntry = {
  readonly record: Record<string, unknown>;
  readonly sourceIndex: number;
  readonly filingId: string;
  readonly createdAt: string;
  readonly declarationId: string;
  readonly calculationRunId: string;
  readonly reportingPeriodStart: string;
  readonly reportingPeriodEnd: string;
  readonly integrityHash: string;
  readonly selectionKey: string;
};

const CHUNK_OPTIONS: readonly ChunkSize[] = [10, 25, 50] as const;
const TABLET_SPLIT_MIN_WIDTH = 880;
const NARROW_MOBILE_MAX_WIDTH = 479;
const DETAIL_PRIORITY_FIELDS = [
  "filing_id",
  "created_at",
  "declaration_id",
  "reporting_period_start",
  "reporting_period_end",
] as const;

const DETAIL_FIELD_ORDER = [
  "filing_id",
  "created_at",
  "declaration_id",
  "calculation_run_id",
  "reporting_period_start",
  "reporting_period_end",
  "eu_reference_dataset_id",
  "eu_reference_as_of_date",
  "supersedes_record_id",
  "superseded_at",
  "integrity_hash",
] as const;

const TOKEN_WRAP: React.CSSProperties = {
  whiteSpace: "normal" as const,
  overflowWrap: "anywhere",
  wordBreak: "normal" as const,
  hyphens: "none" as const,
};

const LABEL: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  letterSpacing: typography.letterSpacing.wider,
  color: colors.inkMute,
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

const ID_VALUE: React.CSSProperties = {
  ...VALUE,
  overflowWrap: "anywhere",
  wordBreak: "normal",
};

const LABEL_COMPACT: React.CSSProperties = {
  ...LABEL,
  fontSize: typography.fontSize.xs,
  letterSpacing: typography.letterSpacing.widest,
  lineHeight: 1.3,
};

const VALUE_COMPACT: React.CSSProperties = {
  ...VALUE,
  fontSize: typography.fontSize.sm,
  lineHeight: 1.4,
};

const CONTAINER: React.CSSProperties = {
  maxWidth: "100%",
  width: "100%",
  minWidth: 0,
};

const SCREEN_HEAD: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "var(--fov-head-columns, minmax(0, 1fr) auto)" as React.CSSProperties["gridTemplateColumns"],
  gap: spacing[5],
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
  fontSize: "var(--fov-title-size, 26px)",
  lineHeight: "1.12",
  fontWeight: 600,
  letterSpacing: typography.letterSpacing.tight,
  margin: 0,
  color: colors.ink,
  fontFamily: typography.fontFamily.sans,
  minWidth: 0,
  whiteSpace: "normal" as const,
  overflowWrap: "normal",
  wordBreak: "normal" as const,
  hyphens: "none" as const,
};

const META: React.CSSProperties = {
  textAlign: "var(--fov-meta-align, right)" as React.CSSProperties["textAlign"],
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
  borderRadius: borderRadius.sm,
};

const INPUT: React.CSSProperties = {
  height: "36px",
  padding: "0 11px",
  fontSize: typography.fontSize.sm,
  fontFamily: typography.fontFamily.mono,
  border: `1px solid ${colors.line}`,
  background: colors.paper,
  color: colors.ink,
  borderRadius: borderRadius.md,
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box" as const,
  appearance: "none",
  WebkitAppearance: "none",
  outline: "none",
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
  minWidth: 0,
  appearance: "none",
  WebkitAppearance: "none",
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 5l3 3 3-3' fill='none' stroke='%236B7280' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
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

const BTN_SECONDARY_TEXT: React.CSSProperties = {
  border: "none",
  padding: "0",
  background: "transparent",
  fontFamily: typography.fontFamily.mono,
  cursor: "pointer",
  fontSize: "11px",
  letterSpacing: "normal",
  textTransform: "none" as const,
  color: colors.inkMute,
  borderRadius: borderRadius.none,
  marginBottom: spacing[2],
  appearance: "none",
  WebkitAppearance: "none",
  outline: "none",
  textDecoration: "underline",
};

const BTN_PRIMARY: React.CSSProperties = {
  ...BTN_SECONDARY_TEXT,
  border: `1px solid ${colors.ink}`,
  background: colors.ink,
  color: colors.paper,
  fontWeight: 600,
  padding: "6px 14px",
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.wider,
  textDecoration: "none",
  borderRadius: borderRadius.sm,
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

const FIELD_ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
};

const GEN_GRID_3: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: spacing[2],
  marginBottom: spacing[2],
};

const GEN_GRID_2: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: spacing[2],
  marginBottom: spacing[2],
};

const STATUS_LINE: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  marginTop: spacing[2],
  padding: `${spacing[2]} ${spacing[3]}`,
  background: colors.paper3,
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
};

const MASTER_DETAIL_SPLIT: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.08fr) minmax(0, 0.92fr)",
  gap: spacing[3],
  alignItems: "start",
  minWidth: 0,
};

const SURFACE_FRAME: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.md,
  padding: spacing[3],
  background: colors.paper,
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const SURFACE_HEAD: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
  flexWrap: "wrap",
  minWidth: 0,
};

const SURFACE_TITLE: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
};

const SUMMARY_LIST: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const SUMMARY_ROW: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.md,
  background: colors.paper,
  padding: spacing[2],
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gap: spacing[2],
  alignItems: "center",
  minWidth: 0,
};

const SUMMARY_ROW_ACTIVE: React.CSSProperties = {
  border: `1px solid ${colors.ink}`,
  background: colors.paper2,
};

const SUMMARY_TITLE: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.ink,
  margin: 0,
  ...TOKEN_WRAP,
};

const SUMMARY_META: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: spacing[1],
  minWidth: 0,
};

const SUMMARY_META_MOBILE: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: spacing[1],
  minWidth: 0,
};

const SUMMARY_META_ITEM: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  ...TOKEN_WRAP,
};

const CARD_REF_ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
};

const META_BLOCK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
};

const FILTER_BAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: spacing[2],
  alignItems: "end",
  minWidth: 0,
};

const DETAIL_GRID: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: spacing[2],
  minWidth: 0,
};

const DETAIL_GRID_NARROW: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: spacing[2],
  minWidth: 0,
};

const DETAIL_ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
};

const DETAIL_ROW_NARROW: React.CSSProperties = {
  ...DETAIL_ROW,
  gap: "5px",
  paddingBottom: spacing[1],
};

const DETAIL_GROUP_PRIMARY: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: spacing[2],
  minWidth: 0,
};

const DETAIL_GROUP_SECONDARY: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: spacing[2],
  minWidth: 0,
  marginTop: spacing[1],
  paddingTop: spacing[2],
  borderTop: `1px solid ${colors.line}`,
};

const DETAIL_SECTION: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
  marginTop: spacing[1],
};

const DETAIL_SECTION_NARROW: React.CSSProperties = {
  ...DETAIL_SECTION,
  gap: spacing[3],
};

const NARROW_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const NARROW_KEY_VALUE_BLOCK: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper2,
  padding: spacing[2],
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
};

const TAG: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  padding: "3px 8px",
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
  background: colors.paper2,
  color: colors.inkSoft,
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  fontVariantNumeric: "tabular-nums",
  maxWidth: "100%",
  minWidth: 0,
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  wordBreak: "normal",
};

const HASH: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  fontFamily: typography.fontFamily.mono,
  color: colors.inkMute,
  padding: spacing[2],
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
  background: colors.paper2,
  display: "block",
  width: "100%",
  ...TOKEN_WRAP,
};

const PRE: React.CSSProperties = {
  background: colors.paper3,
  padding: spacing[3],
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  overflowX: "auto",
  whiteSpace: "pre-wrap" as const,
  wordBreak: "normal" as const,
  overflowWrap: "anywhere",
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
  margin: 0,
  minWidth: 0,
};

const TABLE: React.CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  minWidth: 0,
};

const TH: React.CSSProperties = {
  fontSize: "11px",
  textTransform: "uppercase" as const,
  letterSpacing: "0.08em",
  color: colors.inkMute,
  fontWeight: 500,
  padding: "10px 0",
  borderBottom: `1px solid ${colors.line}`,
  textAlign: "left",
};

const TD: React.CSSProperties = {
  fontSize: typography.fontSize.base,
  padding: "12px 0",
  borderBottom: `1px solid ${colors.line}`,
  verticalAlign: "top",
  minWidth: 0,
  ...TOKEN_WRAP,
};

const TD_RECORD: React.CSSProperties = {
  ...TD,
  maxWidth: "220px",
};

const BREAKDOWN_RESULT: React.CSSProperties = {
  fontSize: typography.fontSize.base,
  fontFamily: typography.fontFamily.mono,
  fontWeight: typography.fontWeight.semibold,
  color: colors.ink,
  fontVariantNumeric: "tabular-nums",
};

const CFO_TOTAL_BOX: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderTop: `3px solid ${colors.ink}`,
  borderRadius: borderRadius.none,
  padding: "18px 16px",
  background: colors.paper,
  minWidth: 0,
};

const CFO_AUDIT_BOX: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderLeft: `3px solid ${colors.ink}`,
  borderRadius: borderRadius.none,
  padding: "14px 16px",
  background: colors.paper2,
  minWidth: 0,
};

const CFO_SECTION_TITLE: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.wider,
  color: colors.inkSoft,
  fontWeight: typography.fontWeight.bold,
  marginBottom: spacing[2],
  paddingBottom: spacing[1],
  borderBottom: `1px solid ${colors.line}`,
};

const CFO_CAPTION: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  fontFamily: typography.fontFamily.sans,
  color: colors.inkMute,
  lineHeight: typography.lineHeight.normal,
};

const CFO_TOTAL_NUM: React.CSSProperties = {
  fontSize: "40px",
  fontFamily: typography.fontFamily.mono,
  fontWeight: 700,
  color: colors.ink,
  fontVariantNumeric: "tabular-nums",
  lineHeight: "1.1",
  letterSpacing: "-0.03em",
};

const CFO_TOTAL_UNIT: React.CSSProperties = {
  fontSize: typography.fontSize.sm,
  fontFamily: typography.fontFamily.mono,
  fontWeight: typography.fontWeight.normal,
  color: colors.inkMute,
  marginLeft: spacing[1],
  verticalAlign: "baseline",
};

const LINEAGE_WRAP: React.CSSProperties = {
  position: "relative",
  paddingLeft: "12px",
};

const LINEAGE_RULE: React.CSSProperties = {
  position: "absolute",
  left: "0",
  top: "24px",
  bottom: "24px",
  width: "1px",
  background: colors.line,
};

const LINEAGE_STEP: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: spacing[2],
  padding: `${spacing[2]} 0`,
  minWidth: 0,
};

const LINEAGE_DOT: React.CSSProperties = {
  width: "8px",
  height: "8px",
  borderRadius: "50%",
  background: colors.line,
  flexShrink: 0,
};

const LINEAGE_STEP_NAME: React.CSSProperties = {
  fontSize: typography.fontSize.base,
  fontFamily: typography.fontFamily.sans,
  color: colors.ink,
  fontWeight: typography.fontWeight.medium,
  minWidth: "120px",
};

const LINEAGE_MOBILE_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const LINEAGE_MOBILE_STEP: React.CSSProperties = {
  ...NARROW_KEY_VALUE_BLOCK,
  gap: spacing[1],
};

const LINEAGE_MOBILE_TOKEN: React.CSSProperties = {
  ...TAG,
  width: "100%",
  display: "block",
};

const SOURCE_TAG: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  color: colors.inkFaint,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
  ...TOKEN_WRAP,
};

const EMPTY_TEXT: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  ...TOKEN_WRAP,
};

const RESPONSIVE_CSS = `
.fov-screen-head {
  --fov-title-size: 26px;
  --fov-meta-align: right;
  --fov-head-columns: minmax(0, 1fr) auto;
}
.fov-meta-signals {
  display: flex;
  gap: ${spacing[2]};
  justify-content: flex-end;
  flex-wrap: wrap;
}
.fov-summary-row {
  min-height: 78px;
}
.fov-gen-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${spacing[2]};
}
.fov-gen-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${spacing[2]};
}
.fov-breakdown-wrap {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
}
.fov-breakdown-table {
  min-width: 560px;
}
.fov-breakdown-stack {
  display: flex;
  flex-direction: column;
  gap: ${spacing[2]};
}
.fov-breakdown-stack-item {
  border: 1px solid ${colors.line};
  border-radius: ${borderRadius.sm};
  background: ${colors.paper2};
  padding: ${spacing[2]};
  min-width: 0;
}
@media (max-width: 1023px) {
  .fov-meta-signals {
    justify-content: flex-start;
  }
  .fov-gen-grid-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}
@media (max-width: 767px) {
  .fov-screen-head {
    --fov-head-columns: 1fr;
    gap: ${spacing[2]};
    --fov-title-size: 20px;
    --fov-meta-align: left;
  }
  .fov-meta-signals {
    justify-content: flex-start;
  }
  .fov-gen-grid-3,
  .fov-gen-grid-2 {
    grid-template-columns: 1fr !important;
  }
  .fov-breakdown-table {
    min-width: 0;
    width: 100%;
  }
}
`;

interface FilingOutputViewerProps {
  readonly onNavigateToAudit?: () => void;
}

function extractProductHint(edr: Record<string, unknown>): string | null {
  const src = edr["declared_emission_factor_source"];
  if (typeof src !== "string") return null;
  const parts = src.split(" - ");
  const product = parts.length >= 2 ? parts[parts.length - 1]!.trim() : null;
  return product && product.length > 0 ? product : null;
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString("en-US");
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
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
  return {
    pageRows: rows.slice(start, start + chunkSize),
    pageCount,
    safePage,
  };
}

function buildFilingSelectionKey(filingId: string, createdAt: string, integrityHash: string, sourceIndex: number): string {
  return `${filingId}::${createdAt}::${integrityHash}::${sourceIndex}`;
}

function toDisplayValue(value: unknown): string {
  if (value == null) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function compactIdentifier(value: string): string {
  const normalized = String(value ?? "");
  if (normalized.length <= 18) {
    return normalized;
  }
  return `${normalized.slice(0, 8)}...${normalized.slice(-4)}`;
}

function buildFilingEntries(records: readonly Record<string, unknown>[]): readonly FilingEntry[] {
  return records.map((record, sourceIndex) => {
    const filingId = String(record["filing_id"] ?? "");
    const createdAt = String(record["created_at"] ?? "");
    const declarationId = String(record["declaration_id"] ?? "");
    const calculationRunId = String(record["calculation_run_id"] ?? "");
    const reportingPeriodStart = String(record["reporting_period_start"] ?? "");
    const reportingPeriodEnd = String(record["reporting_period_end"] ?? "");
    const integrityHash = String(record["integrity_hash"] ?? "");
    return {
      record,
      sourceIndex,
      filingId,
      createdAt,
      declarationId,
      calculationRunId,
      reportingPeriodStart,
      reportingPeriodEnd,
      integrityHash,
      selectionKey: buildFilingSelectionKey(filingId, createdAt, integrityHash, sourceIndex),
    };
  });
}

function resolveDetailFieldOrder(record: Record<string, unknown>): readonly string[] {
  const orderedKeys: string[] = [];
  DETAIL_FIELD_ORDER.forEach((fieldKey) => {
    if (
      (fieldKey === "supersedes_record_id" || fieldKey === "superseded_at") &&
      String(record[fieldKey] ?? "") === ""
    ) {
      return;
    }
    orderedKeys.push(fieldKey);
  });
  return orderedKeys;
}

function renderChunkControls(
  keyPrefix: string,
  chunkSize: ChunkSize,
  isMobileViewport: boolean,
  onChunkSizeChange: (value: ChunkSize) => void,
): React.ReactElement {
  const controlsStackStyle: React.CSSProperties = isMobileViewport
    ? { display: "flex", alignItems: "stretch", gap: spacing[1], width: "100%", minWidth: 0 }
    : { display: "flex", alignItems: "center", gap: spacing[1] };
  const controlButtonStyle = (value: ChunkSize): React.CSSProperties => ({
    ...SMALL_BTN,
    border: value === chunkSize ? `1px solid ${colors.ink}` : SMALL_BTN.border,
    color: value === chunkSize ? colors.ink : SMALL_BTN.color,
    ...(isMobileViewport ? { flex: "1 1 0", minWidth: 0, padding: "7px 8px", minHeight: "38px" } : null),
  });

  return React.createElement(
    "div",
    { style: { display: "flex", alignItems: "center", gap: spacing[2], flexWrap: "wrap", minWidth: 0 } },
    React.createElement("span", { style: PAGE_TEXT }, "Rows"),
    React.createElement(
      "div",
      { style: controlsStackStyle },
      ...CHUNK_OPTIONS.map((value) => React.createElement(
        "button",
        {
          key: `${keyPrefix}-${value}`,
          type: "button",
          style: controlButtonStyle(value),
          onClick: () => onChunkSizeChange(value),
          "aria-label": `${keyPrefix}/chunk/${value}`,
        },
        String(value),
      )),
    ),
  );
}

export function FilingOutputViewer({ onNavigateToAudit }: FilingOutputViewerProps): React.ReactElement {
  const api = useApi();
  const [records, setRecords] = useState<readonly Record<string, unknown>[]>([]);
  const [calculations, setCalculations] = useState<readonly Record<string, unknown>[]>([]);
  const [edrs, setEdrs] = useState<readonly Record<string, unknown>[]>([]);

  const [declarations, setDeclarations] = useState<readonly Record<string, unknown>[]>([]);
  const [selectedDeclarationId, setSelectedDeclarationId] = useState("");
  const [filingId, setFilingId] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [reportingPeriodStart, setReportingPeriodStart] = useState("");
  const [reportingPeriodEnd, setReportingPeriodEnd] = useState("");
  const [euReferenceDatasetId, setEuReferenceDatasetId] = useState("");
  const [euReferenceAsOfDate, setEuReferenceAsOfDate] = useState("");
  const [supersedesRecordId, setSupersedesRecordId] = useState("");
  const [supersededAt, setSupersededAt] = useState("");
  const [genStatus, setGenStatus] = useState<string | null>(null);

  const [listQuery, setListQuery] = useState("");
  const [listDeclarationFilter, setListDeclarationFilter] = useState("all");
  const [listCalculationFilter, setListCalculationFilter] = useState("all");
  const [listChunkSize, setListChunkSize] = useState<ChunkSize>(10);
  const [listPage, setListPage] = useState(0);

  const [selectedFilingSelectionKey, setSelectedFilingSelectionKey] = useState<string | null>(null);
  const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>("list");
  const [detailRawExpanded, setDetailRawExpanded] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return 1024;
    }
    return window.innerWidth;
  });

  const refreshDeclarations = useCallback(async () => {
    try {
      const next = await api.getAllDeclarations();
      setDeclarations(Array.isArray(next) ? next : []);
    } catch {
      setDeclarations([]);
    }
  }, [api]);

  const refreshRecords = useCallback(async () => {
    try {
      const next = await api.getAllFilings();
      setRecords(Array.isArray(next) ? next : []);
    } catch {
      setRecords([]);
    }
  }, [api]);

  const refreshCalculations = useCallback(async () => {
    try {
      const next = await api.getAllCalculations();
      setCalculations(Array.isArray(next) ? next : []);
    } catch {
      setCalculations([]);
    }
  }, [api]);

  const refreshEdrs = useCallback(async () => {
    try {
      const next = await api.getAllEdrs();
      setEdrs(Array.isArray(next) ? next : []);
    } catch {
      setEdrs([]);
    }
  }, [api]);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshRecords(), refreshCalculations(), refreshEdrs(), refreshDeclarations()]);
  }, [refreshRecords, refreshCalculations, refreshEdrs, refreshDeclarations]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const onDeclarationCreated = () => { void refreshDeclarations(); };
    const onFilingCreated = () => { void refreshRecords(); };
    const onRuntimeUpdated = () => { void refreshAll(); };
    window.addEventListener("declaration-created", onDeclarationCreated);
    window.addEventListener("filing-output-created", onFilingCreated);
    window.addEventListener("demo-runtime-state-updated", onRuntimeUpdated);
    return () => {
      window.removeEventListener("declaration-created", onDeclarationCreated);
      window.removeEventListener("filing-output-created", onFilingCreated);
      window.removeEventListener("demo-runtime-state-updated", onRuntimeUpdated);
    };
  }, [refreshDeclarations, refreshRecords, refreshAll]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    setListPage(0);
    setSelectedFilingSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  }, [listQuery, listDeclarationFilter, listCalculationFilter, listChunkSize]);

  const entries = useMemo(() => buildFilingEntries(records), [records]);

  const declarationFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.declarationId) {
        next.add(entry.declarationId);
      }
    });
    return Array.from(next);
  }, [entries]);

  const calculationFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.calculationRunId) {
        next.add(entry.calculationRunId);
      }
    });
    return Array.from(next);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (listDeclarationFilter !== "all" && entry.declarationId !== listDeclarationFilter) {
        return false;
      }
      if (listCalculationFilter !== "all" && entry.calculationRunId !== listCalculationFilter) {
        return false;
      }
      return includesQuery(
        [
          entry.filingId,
          entry.createdAt,
          entry.declarationId,
          entry.calculationRunId,
          entry.reportingPeriodStart,
          entry.reportingPeriodEnd,
          entry.integrityHash,
          entry.record["eu_reference_dataset_id"],
          entry.record["eu_reference_as_of_date"],
          entry.record["supersedes_record_id"],
          entry.record["superseded_at"],
        ],
        listQuery,
      );
    });
  }, [entries, listDeclarationFilter, listCalculationFilter, listQuery]);

  const listChunk = useMemo(
    () => resolveChunk(filteredEntries, listChunkSize, listPage),
    [filteredEntries, listChunkSize, listPage],
  );

  useEffect(() => {
    if (listChunk.safePage !== listPage) {
      setListPage(listChunk.safePage);
      setSelectedFilingSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.safePage, listPage]);

  useEffect(() => {
    if (!selectedFilingSelectionKey) {
      return;
    }
    const hasSelection = entries.some((entry) => entry.selectionKey === selectedFilingSelectionKey);
    if (!hasSelection) {
      setSelectedFilingSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [entries, selectedFilingSelectionKey]);

  useEffect(() => {
    if (!selectedFilingSelectionKey) {
      return;
    }
    const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedFilingSelectionKey);
    if (!hasVisibleSelection) {
      setSelectedFilingSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.pageRows, selectedFilingSelectionKey]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedFilingSelectionKey]);

  const isMobileViewport = viewportWidth <= 767;
  const isNarrowMobileViewport = viewportWidth <= NARROW_MOBILE_MAX_WIDTH;
  const isTabletViewport = viewportWidth >= 768 && viewportWidth <= 1023;
  const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH);

  useEffect(() => {
    if (isSplitView && mobileScreenMode !== "list") {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode]);

  useEffect(() => {
    if (!isSplitView && mobileScreenMode === "detail" && !selectedFilingSelectionKey) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedFilingSelectionKey]);

  const selectedEntry = selectedFilingSelectionKey
    ? entries.find((entry) => entry.selectionKey === selectedFilingSelectionKey) ?? null
    : null;

  function findCalculation(crId: string): Record<string, unknown> | undefined {
    return calculations.find(c => String(c["calculation_id"]) === crId);
  }

  function extractTotalEmissions(fo: Record<string, unknown>): { value: string; numeric: number; unit: string } {
    const cv = fo["computed_values"];
    if (cv && typeof cv === "object" && cv !== null) {
      const entries = Object.entries(cv as Record<string, unknown>);
      if (entries.length > 0) {
        const last = entries[entries.length - 1]!;
        const num = typeof last[1] === "number" ? last[1] : parseFloat(String(last[1]));
        return {
          value: isNaN(num) ? String(last[1]) : formatNumber(num),
          numeric: isNaN(num) ? 0 : num,
          unit: "tCO2e",
        };
      }
    }
    return { value: String(fo["computed_values"] ?? "—"), numeric: 0, unit: "tCO2e" };
  }

  function extractCrOutputBreakdown(cr: Record<string, unknown>): { key: string; value: string; numeric: number }[] {
    const ov = cr["output_values"];
    if (ov && typeof ov === "object" && ov !== null) {
      return Object.entries(ov as Record<string, unknown>).map(([k, v]) => {
        const num = typeof v === "number" ? v : parseFloat(String(v));
        return {
          key: k,
          value: isNaN(num) ? String(v) : formatNumber(num),
          numeric: isNaN(num) ? 0 : num,
        };
      });
    }
    return [];
  }

  function extractEdrIds(cr: Record<string, unknown>): string[] {
    const edrIds = cr["emissions_data_record_ids"];
    if (Array.isArray(edrIds)) return edrIds.map(String);
    return [];
  }

  function findEdr(edrId: string): Record<string, unknown> | undefined {
    return edrs.find(e => String(e["record_id"]) === edrId);
  }

  const handleGenerateFiling = useCallback(async () => {
    try {
      setGenStatus(null);
      const declaration = declarations.find(d => String(d["declaration_id"]) === selectedDeclarationId);
      if (!declaration) {
        setGenStatus("SELECT A SOURCE DECLARATION");
        return;
      }
      if (!filingId || !createdAt || !reportingPeriodStart || !reportingPeriodEnd || !euReferenceDatasetId || !euReferenceAsOfDate) {
        setGenStatus("ALL REQUIRED FIELDS MUST BE PROVIDED");
        return;
      }
      await api.generateFiling({
        declaration,
        filing_id: filingId,
        created_at: createdAt,
        reporting_period_start: reportingPeriodStart,
        reporting_period_end: reportingPeriodEnd,
        eu_reference_dataset_id: euReferenceDatasetId,
        eu_reference_as_of_date: euReferenceAsOfDate,
        supersedes_record_id: supersedesRecordId || null,
        superseded_at: supersededAt || null,
      });
      setGenStatus("FILING OUTPUT CREATED");
      setFilingId("");
      setCreatedAt("");
      setReportingPeriodStart("");
      setReportingPeriodEnd("");
      setEuReferenceDatasetId("");
      setEuReferenceAsOfDate("");
      setSupersedesRecordId("");
      setSupersededAt("");
      setSelectedDeclarationId("");
      await refreshRecords();
      window.dispatchEvent(new CustomEvent("filing-output-created"));
    } catch {
      setGenStatus("REQUEST FAILED");
    }
  }, [
    api,
    declarations,
    selectedDeclarationId,
    filingId,
    createdAt,
    reportingPeriodStart,
    reportingPeriodEnd,
    euReferenceDatasetId,
    euReferenceAsOfDate,
    supersedesRecordId,
    supersededAt,
    refreshRecords,
  ]);

  const handleSelectEntry = (selectionKey: string): void => {
    setSelectedFilingSelectionKey(selectionKey);
    setDetailRawExpanded(false);
    if (!isSplitView) {
      setMobileScreenMode("detail");
    }
  };

  const handleCloseDetail = (): void => {
    setSelectedFilingSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleChunkSizeChange = (nextSize: ChunkSize): void => {
    if (listChunkSize === nextSize) {
      return;
    }
    setListChunkSize(nextSize);
    setListPage(0);
    setSelectedFilingSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handlePrevPage = (): void => {
    setListPage((prev) => Math.max(0, prev - 1));
    setSelectedFilingSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleNextPage = (): void => {
    setListPage((prev) => Math.min(listChunk.pageCount - 1, prev + 1));
    setSelectedFilingSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const summaryRows = listChunk.pageRows.map((entry) => {
    const isActive = selectedFilingSelectionKey === entry.selectionKey;
    const rowBaseStyle: React.CSSProperties = isMobileViewport
      ? {
        ...SUMMARY_ROW,
        gridTemplateColumns: "1fr",
        alignItems: "start",
        minHeight: "72px",
      }
      : SUMMARY_ROW;
    const rowStyle = isActive ? { ...rowBaseStyle, ...SUMMARY_ROW_ACTIVE } : rowBaseStyle;
    const displayLabel = `${compactIdentifier(entry.filingId || `row-${entry.sourceIndex + 1}`)} · Row ${String(entry.sourceIndex + 1).padStart(2, "0")}`;

    const summaryMetaRows = isMobileViewport
      ? [
        `created_at ${entry.createdAt}`,
        `declaration_id ${entry.declarationId}`,
        `period ${entry.reportingPeriodStart} to ${entry.reportingPeriodEnd}`,
        `calculation_run_id ${entry.calculationRunId}`,
      ]
      : [
        `created_at ${entry.createdAt}`,
        `declaration_id ${entry.declarationId}`,
        `period ${entry.reportingPeriodStart} to ${entry.reportingPeriodEnd}`,
        `calculation_run_id ${entry.calculationRunId}`,
      ];

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: rowStyle,
        className: "fov-summary-row",
        "data-filing-selection-key": entry.selectionKey,
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: spacing[1], minWidth: 0 } },
        React.createElement("div", { style: SUMMARY_TITLE }, displayLabel),
        React.createElement("div", { style: { ...SUMMARY_META_ITEM, color: colors.ink } }, `RAW filing_id ${entry.filingId}`),
        React.createElement("div", { style: SOURCE_TAG }, "SOURCE: CALCULATION ENGINE"),
        React.createElement(
          "div",
          { style: isMobileViewport ? SUMMARY_META_MOBILE : SUMMARY_META, className: "fov-summary-meta" },
          ...summaryMetaRows.map((rowValue, index) => React.createElement(
            "div",
            { key: `${entry.selectionKey}/meta/${index}`, style: SUMMARY_META_ITEM },
            rowValue,
          )),
        ),
      ),
      React.createElement(
        "button",
        {
          type: "button",
          style: isMobileViewport
            ? { ...SMALL_BTN, width: "100%", minHeight: "38px", marginTop: spacing[1] }
            : SMALL_BTN,
          onClick: () => handleSelectEntry(entry.selectionKey),
          "aria-label": `open-filing-detail-${entry.selectionKey}`,
          "data-filing-trigger-key": entry.selectionKey,
        },
        "Inspect",
      ),
    );
  });

  const detailFieldKeys = selectedEntry ? resolveDetailFieldOrder(selectedEntry.record) : [];
  const detailFieldKeysForNarrowMobile = selectedEntry
    ? [
      ...DETAIL_PRIORITY_FIELDS.filter((fieldKey) => detailFieldKeys.includes(fieldKey)),
      ...detailFieldKeys.filter((fieldKey) => !DETAIL_PRIORITY_FIELDS.includes(fieldKey as typeof DETAIL_PRIORITY_FIELDS[number])),
    ]
    : [];

  const isNarrowMobileDetailLayout = isNarrowMobileViewport && !isSplitView;

  const detailCoreGrid = selectedEntry
    ? React.createElement(
      "div",
      {
        style: isNarrowMobileDetailLayout ? DETAIL_GRID_NARROW : DETAIL_GRID,
        className: isNarrowMobileDetailLayout ? "fov-detail-grid fov-detail-grid-mobile-single-column" : "fov-detail-grid",
      },
      ...(isNarrowMobileDetailLayout
        ? [
          React.createElement(
            "div",
            { key: "detail-group-primary", style: DETAIL_GROUP_PRIMARY },
            ...detailFieldKeysForNarrowMobile.slice(0, DETAIL_PRIORITY_FIELDS.length).map((fieldKey) => React.createElement(
              "div",
              { key: fieldKey, style: DETAIL_ROW_NARROW, className: fieldKey === "integrity_hash" ? "fov-hash-row" : undefined },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
              React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
            )),
          ),
          React.createElement(
            "div",
            { key: "detail-group-secondary", style: DETAIL_GROUP_SECONDARY },
            ...detailFieldKeysForNarrowMobile.slice(DETAIL_PRIORITY_FIELDS.length).map((fieldKey) => React.createElement(
              "div",
              { key: fieldKey, style: DETAIL_ROW_NARROW, className: fieldKey === "integrity_hash" ? "fov-hash-row" : undefined },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
              React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
            )),
          ),
        ]
        : detailFieldKeys.map((fieldKey) => React.createElement(
          "div",
          { key: fieldKey, style: DETAIL_ROW, className: fieldKey === "integrity_hash" ? "fov-hash-row" : undefined },
          React.createElement("div", { style: LABEL }, formatDisplayLabel(fieldKey)),
          React.createElement("div", { style: VALUE }, toDisplayValue(selectedEntry.record[fieldKey])),
        ))),
    )
    : null;

  const selectedCalculation = selectedEntry ? findCalculation(selectedEntry.calculationRunId) : undefined;

  const breakdownSection = selectedEntry
    ? React.createElement(
      "div",
      { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
      React.createElement("div", { style: SURFACE_TITLE }, "Computation Breakdown"),
      React.createElement(
        "div",
        { style: NARROW_STACK },
        React.createElement(
          "div",
          { style: CFO_TOTAL_BOX },
          React.createElement("div", { style: CFO_SECTION_TITLE }, "Total Emissions"),
          React.createElement("div", { style: { ...CFO_CAPTION, marginBottom: spacing[2] } }, "Total emissions for this filing period"),
          React.createElement(
            "div",
            null,
            React.createElement("span", { style: CFO_TOTAL_NUM }, extractTotalEmissions(selectedEntry.record).value),
            React.createElement("span", { style: CFO_TOTAL_UNIT }, extractTotalEmissions(selectedEntry.record).unit),
          ),
        ),
        React.createElement(
          "div",
          { style: { ...CFO_TOTAL_BOX, borderTop: `1px solid ${colors.line}` } },
          React.createElement("div", { style: CFO_SECTION_TITLE }, "Computation Lineage"),
          isNarrowMobileDetailLayout
            ? React.createElement(
              "div",
              { style: LINEAGE_MOBILE_STACK, className: "fov-lineage-mobile-stack" },
              React.createElement(
                "div",
                { style: LINEAGE_MOBILE_STEP, className: "fov-lineage-mobile-step" },
                React.createElement("div", { style: LABEL_COMPACT }, "Final reported value"),
                React.createElement("div", { style: LINEAGE_MOBILE_TOKEN, className: "fov-lineage-mobile-token" }, selectedEntry.filingId),
              ),
              selectedEntry.declarationId && React.createElement(
                "div",
                { style: LINEAGE_MOBILE_STEP, className: "fov-lineage-mobile-step" },
                React.createElement("div", { style: LABEL_COMPACT }, "Declared emissions"),
                React.createElement("div", { style: LINEAGE_MOBILE_TOKEN, className: "fov-lineage-mobile-token" }, selectedEntry.declarationId),
              ),
              selectedEntry.calculationRunId && React.createElement(
                "div",
                { style: LINEAGE_MOBILE_STEP, className: "fov-lineage-mobile-step" },
                React.createElement("div", { style: LABEL_COMPACT }, "Calculated results"),
                React.createElement("div", { style: LINEAGE_MOBILE_TOKEN, className: "fov-lineage-mobile-token" }, selectedEntry.calculationRunId),
              ),
            )
            : React.createElement(
              "div",
              { style: LINEAGE_WRAP },
              React.createElement("div", { style: LINEAGE_RULE }),
              React.createElement(
                "div",
                { style: LINEAGE_STEP },
                React.createElement("span", { style: LINEAGE_DOT }),
                React.createElement("span", { style: LINEAGE_STEP_NAME }, "Final reported value"),
                React.createElement("span", { style: TAG }, selectedEntry.filingId),
              ),
              selectedEntry.declarationId && React.createElement(
                "div",
                { style: LINEAGE_STEP },
                React.createElement("span", { style: LINEAGE_DOT }),
                React.createElement("span", { style: LINEAGE_STEP_NAME }, "Declared emissions"),
                React.createElement("span", { style: TAG }, selectedEntry.declarationId),
              ),
              selectedEntry.calculationRunId && React.createElement(
                "div",
                { style: LINEAGE_STEP },
                React.createElement("span", { style: LINEAGE_DOT }),
                React.createElement("span", { style: LINEAGE_STEP_NAME }, "Calculated results"),
                React.createElement("span", { style: TAG }, selectedEntry.calculationRunId),
              ),
            ),
        ),
        React.createElement(
          "div",
          { style: { ...CFO_TOTAL_BOX, borderTop: `1px solid ${colors.line}` } },
          React.createElement("div", { style: CFO_SECTION_TITLE }, "Input Breakdown"),
          selectedCalculation
            ? isNarrowMobileDetailLayout
              ? React.createElement(
                "div",
                { className: "fov-breakdown-stack" },
                ...(() => {
                  const outputs = extractCrOutputBreakdown(selectedCalculation);
                  const edrIds = extractEdrIds(selectedCalculation);
                  if (outputs.length === 0) {
                    return [
                      React.createElement(
                        "div",
                        { key: "empty", style: { ...NARROW_KEY_VALUE_BLOCK, background: colors.paper3 } },
                        React.createElement("div", { style: VALUE_COMPACT }, "No output values"),
                      ),
                    ];
                  }
                  return outputs.map((out, index) => {
                    const matchedEdrId = edrIds.length > index ? edrIds[index] : (edrIds.length === 1 ? edrIds[0] : null);
                    const matchedEdr = matchedEdrId ? findEdr(matchedEdrId) : undefined;
                    const productHint = matchedEdr ? extractProductHint(matchedEdr) : null;
                    const inputValue = matchedEdr ? String(matchedEdr["declared_value"] ?? "") : "Input unavailable";
                    const inputUnit = matchedEdr ? String(matchedEdr["declared_unit"] ?? "") : "";
                    const recordText = matchedEdrId ? (productHint ? `${matchedEdrId} · ${productHint}` : matchedEdrId) : "—";
                    return React.createElement(
                      "div",
                      { key: `${selectedEntry.selectionKey}/breakdown-mobile/${index}`, className: "fov-breakdown-stack-item" },
                      React.createElement("div", { style: LABEL_COMPACT }, "Input"),
                      React.createElement("div", { style: VALUE_COMPACT }, `${inputValue}${inputUnit ? ` ${inputUnit}` : ""}`),
                      React.createElement("div", { style: LABEL_COMPACT }, "Result"),
                      React.createElement("div", { style: { ...VALUE_COMPACT, ...BREAKDOWN_RESULT } }, `${out.value} tCO2e`),
                      React.createElement("div", { style: LABEL_COMPACT }, "Record"),
                      React.createElement("div", { style: VALUE_COMPACT }, recordText),
                    );
                  });
                })(),
              )
              : React.createElement(
                "div",
                { className: "fov-breakdown-wrap" },
                React.createElement(
                  "table",
                  { style: TABLE, className: "fov-breakdown-table" },
                  React.createElement(
                    "thead",
                    null,
                    React.createElement(
                      "tr",
                      null,
                      React.createElement("th", { style: TH }, "Input"),
                      React.createElement("th", { style: TH }, "Result"),
                      React.createElement("th", { style: TH }, "Record"),
                    ),
                  ),
                  React.createElement(
                    "tbody",
                    null,
                    ...(() => {
                      const outputs = extractCrOutputBreakdown(selectedCalculation);
                      const edrIds = extractEdrIds(selectedCalculation);
                      if (outputs.length === 0) {
                        return [
                          React.createElement(
                            "tr",
                            { key: "empty" },
                            React.createElement("td", { style: TD, colSpan: 3 }, React.createElement("span", { style: { ...VALUE, color: colors.inkFaint } }, "No output values")),
                          ),
                        ];
                      }
                      return outputs.map((out, index) => {
                        const matchedEdrId = edrIds.length > index ? edrIds[index] : (edrIds.length === 1 ? edrIds[0] : null);
                        const matchedEdr = matchedEdrId ? findEdr(matchedEdrId) : undefined;
                        const productHint = matchedEdr ? extractProductHint(matchedEdr) : null;
                        const inputValue = matchedEdr ? String(matchedEdr["declared_value"] ?? "") : "Input unavailable";
                        const inputUnit = matchedEdr ? String(matchedEdr["declared_unit"] ?? "") : "";
                        return React.createElement(
                          "tr",
                          { key: `${selectedEntry.selectionKey}/breakdown/${index}` },
                          React.createElement("td", { style: TD }, `${inputValue}${inputUnit ? ` ${inputUnit}` : ""}`),
                          React.createElement("td", { style: TD }, React.createElement("span", { style: BREAKDOWN_RESULT }, `${out.value} tCO2e`)),
                          React.createElement(
                            "td",
                            { style: TD_RECORD, title: matchedEdrId ?? "" },
                            matchedEdrId ? (productHint ? `${matchedEdrId} · ${productHint}` : matchedEdrId) : "—",
                          ),
                        );
                      });
                    })(),
                  ),
                ),
              )
            : React.createElement("div", { style: VALUE }, "Calculation data unavailable"),
        ),
        React.createElement(
          "div",
          { style: CFO_AUDIT_BOX },
          React.createElement("div", { style: CFO_SECTION_TITLE }, "Integrity Data"),
          React.createElement("div", { style: { ...LABEL, marginBottom: spacing[1] } }, "integrity_hash"),
          React.createElement("div", { className: "fov-hash-row", style: { minWidth: 0 } }, React.createElement("div", { style: HASH }, String(selectedEntry.record["integrity_hash"] ?? ""))),
          onNavigateToAudit && React.createElement(
            "div",
            { style: { marginTop: spacing[2] } },
            React.createElement(
              "button",
              {
                type: "button",
                style: { ...BTN_PRIMARY, marginBottom: 0 },
                onClick: onNavigateToAudit,
              },
              "View Audit Package",
            ),
          ),
        ),
      ),
    )
    : null;

  const detailSurface = selectedEntry
    ? React.createElement(
      "div",
      { id: "filing-detail-surface", style: SURFACE_FRAME },
      React.createElement(
        "div",
        { style: SURFACE_HEAD },
        React.createElement(
          "div",
          { style: { minWidth: 0, ...TOKEN_WRAP } },
          React.createElement("div", { style: SURFACE_TITLE }, `Selected ${compactIdentifier(selectedEntry.filingId || `row-${selectedEntry.sourceIndex + 1}`)}`),
          React.createElement("div", { style: { ...VALUE, fontSize: typography.fontSize.xs, color: colors.inkMute } }, `RAW filing_id ${selectedEntry.filingId}`),
        ),
        React.createElement(
          "div",
          {
            style: isNarrowMobileDetailLayout
              ? { display: "flex", flexDirection: "column", alignItems: "stretch", gap: spacing[1], width: "100%" }
              : { display: "flex", alignItems: "center", gap: spacing[1], flexWrap: "wrap" },
            className: "fov-detail-actions",
          },
          !isSplitView && React.createElement(
            "button",
            {
              type: "button",
              style: isNarrowMobileDetailLayout ? { ...BTN, width: "100%", minHeight: "38px" } : BTN,
              onClick: handleCloseDetail,
            },
            "Back to List",
          ),
          React.createElement(
            "button",
            {
              type: "button",
              style: isNarrowMobileDetailLayout ? { ...BTN, width: "100%", minHeight: "38px" } : BTN,
              onClick: handleCloseDetail,
            },
            "Close",
          ),
        ),
      ),
      React.createElement(
        "div",
        { style: CARD_REF_ROW, className: "fov-card-ref" },
        React.createElement("div", { style: LABEL }, "Filing Reference"),
        React.createElement("div", { style: ID_VALUE, className: "fov-derived-id" }, selectedEntry.filingId),
      ),
      React.createElement(
        "div",
        {
          style: isNarrowMobileDetailLayout ? DETAIL_GRID_NARROW : DETAIL_GRID,
        },
        React.createElement(
          "div",
          { style: META_BLOCK, className: "fov-meta-block" },
          React.createElement("div", { style: LABEL_COMPACT }, "Source"),
          React.createElement("div", { style: SOURCE_TAG }, "SOURCE: CALCULATION ENGINE"),
        ),
      ),
      detailCoreGrid,
      breakdownSection,
      React.createElement(
        "div",
        {
          className: "fov-actions",
          style: isNarrowMobileDetailLayout
            ? { display: "flex", justifyContent: "flex-start", marginTop: spacing[2], paddingTop: spacing[2], borderTop: `1px solid ${colors.line}` }
            : { display: "flex", justifyContent: "flex-start" },
        },
        React.createElement(
          "button",
          {
            type: "button",
              style: isNarrowMobileDetailLayout ? SMALL_BTN : BTN,
              onClick: () => setDetailRawExpanded((prev) => !prev),
            },
            detailRawExpanded ? "Hide Raw" : "Show Raw",
          ),
        ),
      detailRawExpanded && React.createElement("pre", { style: PRE, "data-filing-raw-payload": "true" }, JSON.stringify(selectedEntry.record, null, 2)),
    )
    : React.createElement(
      "div",
      { id: "filing-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_TITLE }, "Filing Detail"),
      React.createElement("div", { style: EMPTY_TEXT }, "Select a filing output to view details"),
    );

  const listSurface = React.createElement(
    "div",
    { id: "filing-master-surface", style: SURFACE_FRAME },
    React.createElement(
      "div",
      {
        style: isMobileViewport
          ? { ...SURFACE_HEAD, flexDirection: "column", alignItems: "flex-start", gap: spacing[1] }
          : SURFACE_HEAD,
      },
      React.createElement("div", { style: SURFACE_TITLE }, "Filing Master List"),
      React.createElement(
        "div",
        { style: PAGE_TEXT },
        `${filteredEntries.length} visible · Page ${listChunk.safePage + 1}/${listChunk.pageCount}`,
      ),
    ),
    React.createElement(
      "div",
      {
        style: isMobileViewport
          ? { ...FILTER_BAR, gridTemplateColumns: "1fr", gap: spacing[1] }
          : FILTER_BAR,
        className: "fov-filter-bar",
      },
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "LOCAL FILING SEARCH"),
        React.createElement("input", {
          value: listQuery,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          placeholder: "search by filing/declaration/calculation/period/hash",
          style: INPUT,
          "aria-label": "local-filing-search",
        }),
      ),
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "DECLARATION FILTER"),
        React.createElement(
          "select",
          {
            value: listDeclarationFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListDeclarationFilter(e.target.value),
            style: SELECT,
            "aria-label": "local-filing-declaration-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...declarationFilterOptions.map((option) => React.createElement("option", { key: option, value: option }, option)),
        ),
      ),
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CALCULATION FILTER"),
        React.createElement(
          "select",
          {
            value: listCalculationFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListCalculationFilter(e.target.value),
            style: SELECT,
            "aria-label": "local-filing-calculation-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...calculationFilterOptions.map((option) => React.createElement("option", { key: option, value: option }, option)),
        ),
      ),
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CHUNK SIZE"),
        renderChunkControls("filing-list", listChunkSize, isMobileViewport, handleChunkSizeChange),
      ),
    ),
    filteredEntries.length === 0
      ? React.createElement(EmptyStatePanel, {
        text: "No records available",
        prompt: "INPUT REQUIRED →",
        style: { minHeight: "132px" },
      })
      : React.createElement("div", { style: SUMMARY_LIST }, ...summaryRows),
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: isMobileViewport ? "flex-start" : "space-between",
          alignItems: isMobileViewport ? "stretch" : "center",
          flexDirection: isMobileViewport ? "column" : "row",
          gap: spacing[2],
          flexWrap: "wrap",
          minWidth: 0,
        },
      },
      React.createElement("div", { style: PAGE_TEXT }, `Page ${listChunk.safePage + 1}/${listChunk.pageCount}`),
      React.createElement(
        "div",
        {
          style: {
            display: "flex",
            gap: spacing[1],
            alignItems: "center",
            flexWrap: "wrap",
            width: isMobileViewport ? "100%" : "auto",
          },
        },
        React.createElement(
          "button",
          {
            type: "button",
            style: isMobileViewport ? { ...SMALL_BTN, flex: "1 1 0", minWidth: 0, minHeight: "38px" } : SMALL_BTN,
            onClick: handlePrevPage,
            disabled: listChunk.safePage <= 0,
            "aria-label": "filing-page-prev",
          },
          "Prev",
        ),
        React.createElement(
          "button",
          {
            type: "button",
            style: isMobileViewport ? { ...SMALL_BTN, flex: "1 1 0", minWidth: 0, minHeight: "38px" } : SMALL_BTN,
            onClick: handleNextPage,
            disabled: listChunk.safePage >= listChunk.pageCount - 1,
            "aria-label": "filing-page-next",
          },
          "Next",
        ),
      ),
    ),
  );

  const navigationSurface = isSplitView
    ? React.createElement("div", { style: MASTER_DETAIL_SPLIT }, listSurface, detailSurface)
    : mobileScreenMode === "detail" && selectedEntry
      ? detailSurface
      : listSurface;

  const headerEl = React.createElement(
    "header",
    { style: SCREEN_HEAD, className: "fov-screen-head" },
    React.createElement(
      "div",
      null,
      React.createElement(
        "div",
        { style: EYEBROW },
        React.createElement("span", { style: EYEBROW_NUM }, "04"),
        "Filing Outputs",
      ),
      React.createElement("h1", { style: SCREEN_TITLE }, "FILING OUTPUTS"),
    ),
    React.createElement(
      "div",
      { style: META, className: "fov-meta" },
      React.createElement(
        "div",
        { className: "fov-meta-signals" },
        React.createElement("div", { style: SEPARATION_SIGNAL }, "OUTPUT"),
      ),
      React.createElement("div", null, `Count ${records.length}`),
      React.createElement("div", null, `Visible ${filteredEntries.length}`),
      React.createElement("div", null, `Selection ${selectedEntry ? "active" : "none"}`),
    ),
  );

  const generateSection = React.createElement(
    SectionAny,
    { title: "GENERATE FILING OUTPUT" },
    React.createElement(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
      React.createElement(
        "div",
        { style: FIELD_ROW },
        React.createElement("div", { style: LABEL }, "SOURCE DECLARATION"),
        React.createElement(
          "select",
          { style: SELECT, value: selectedDeclarationId, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedDeclarationId(e.target.value) },
          React.createElement("option", { value: "" }, "-- select declaration --"),
          ...declarations.map((d, i) => React.createElement("option", { key: i, value: String(d["declaration_id"] ?? "") }, String(d["declaration_id"] ?? ""))),
        ),
      ),
      React.createElement(
        "div",
        { style: GEN_GRID_3, className: "fov-gen-grid-3" },
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "filing_id"),
          React.createElement("input", { style: INPUT, value: filingId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFilingId(e.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "created_at"),
          React.createElement("input", { style: INPUT, value: createdAt, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCreatedAt(e.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "reporting_period_start"),
          React.createElement("input", { style: INPUT, value: reportingPeriodStart, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setReportingPeriodStart(e.target.value) }),
        ),
      ),
      React.createElement(
        "div",
        { style: GEN_GRID_3, className: "fov-gen-grid-3" },
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "reporting_period_end"),
          React.createElement("input", { style: INPUT, value: reportingPeriodEnd, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setReportingPeriodEnd(e.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "eu_reference_dataset_id"),
          React.createElement("input", { style: INPUT, value: euReferenceDatasetId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEuReferenceDatasetId(e.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "eu_reference_as_of_date"),
          React.createElement("input", { style: INPUT, value: euReferenceAsOfDate, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEuReferenceAsOfDate(e.target.value) }),
        ),
      ),
      React.createElement(
        "div",
        { style: GEN_GRID_2, className: "fov-gen-grid-2" },
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "supersedes_record_id (optional)"),
          React.createElement("input", { style: INPUT, value: supersedesRecordId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setSupersedesRecordId(e.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "superseded_at (optional)"),
          React.createElement("input", { style: INPUT, value: supersededAt, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setSupersededAt(e.target.value) }),
        ),
      ),
      React.createElement("button", { type: "button", style: BTN_PRIMARY, onClick: handleGenerateFiling }, "Generate Filing Output"),
    ),
  );

  return React.createElement(
    "div",
    { style: CONTAINER },
    React.createElement("style", null, RESPONSIVE_CSS),
    headerEl,
    generateSection,
    genStatus && React.createElement("div", { style: STATUS_LINE }, genStatus),
    React.createElement(
      SectionAny,
      {
        title: "Filing Navigation",
        aux: `${filteredEntries.length} entries`,
      },
      navigationSurface,
    ),
    isMobileViewport && React.createElement(
      "div",
      { style: { ...PAGE_TEXT, marginTop: spacing[2] } },
      `Mode ${mobileScreenMode}`,
    ),
  );
}
