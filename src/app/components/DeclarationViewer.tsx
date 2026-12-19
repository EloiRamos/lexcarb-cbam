import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type MobileScreenMode = "list" | "detail";
type ChunkSize = 10 | 25 | 50;

type DeclarationEntry = {
  readonly record: Record<string, unknown>;
  readonly sourceIndex: number;
  readonly declarationId: string;
  readonly createdAt: string;
  readonly importerId: string;
  readonly productCategory: string;
  readonly methodologySummary: string;
  readonly selectionKey: string;
};

const CHUNK_OPTIONS: readonly ChunkSize[] = [10, 25, 50] as const;
const TABLET_SPLIT_MIN_WIDTH = 880;
const NARROW_MOBILE_MAX_WIDTH = 479;
const DETAIL_PRIORITY_FIELDS = [
  "declaration_id",
  "importer_id",
  "product_category",
  "created_at",
  "calculation_run_id",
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
  overflowWrap: "anywhere",
  wordBreak: "normal" as const,
};

const CONTAINER: React.CSSProperties = {
  maxWidth: "100%",
  width: "100%",
  minWidth: 0,
};

const SCREEN_HEAD: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "var(--decl-head-columns, minmax(0, 1fr) auto)" as React.CSSProperties["gridTemplateColumns"],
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
  fontSize: "var(--decl-title-size, 26px)",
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
  textAlign: "var(--decl-meta-align, right)" as React.CSSProperties["textAlign"],
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  lineHeight: 1.5,
  minWidth: 0,
  ...TOKEN_WRAP,
};

const SIGNAL: React.CSSProperties = {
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

const FILTER_BAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.5fr) minmax(170px, 1fr) minmax(170px, 1fr)",
  gap: spacing[2],
  alignItems: "end",
  minWidth: 0,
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

const NARROW_CHIP_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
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

const AGGREGATED_BLOCK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  padding: spacing[2],
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper2,
  minWidth: 0,
};

const AGGREGATED_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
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

const EMPTY_TEXT: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  ...TOKEN_WRAP,
};

const RESPONSIVE_CSS = `
.decl-screen-head {
  --decl-title-size: 26px;
  --decl-meta-align: right;
  --decl-head-columns: minmax(0, 1fr) auto;
}
.decl-meta-signals {
  display: flex;
  gap: ${spacing[2]};
  justify-content: flex-end;
  flex-wrap: wrap;
}
.decl-summary-row {
  min-height: 78px;
}
.decl-gen-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${spacing[2]};
}
.decl-aggregated-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${spacing[2]};
}
@media (max-width: 1023px) {
  .decl-meta-signals {
    justify-content: flex-start;
  }
  .decl-gen-grid-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
}
@media (max-width: 767px) {
  .decl-screen-head {
    --decl-head-columns: 1fr;
    gap: ${spacing[2]};
    --decl-title-size: 20px;
    --decl-meta-align: left;
  }
  .decl-meta-signals {
    justify-content: flex-start;
  }
  .decl-gen-grid-3,
  .decl-aggregated-grid {
    grid-template-columns: 1fr !important;
  }
  .decl-assumption-row {
    flex-direction: column;
    align-items: stretch;
  }
}
`;

function extractAggregatedValues(record: Record<string, unknown>): { key: string; value: string }[] {
  const computedOutputs = record["computed_outputs"];
  if (computedOutputs && typeof computedOutputs === "object" && computedOutputs !== null) {
    return Object.entries(computedOutputs as Record<string, unknown>).map(([k, v]) => ({
      key: k,
      value: typeof v === "number" ? v.toPrecision(6) : String(v),
    }));
  }
  return [];
}

function parseAggregatedRecordKey(key: string): { recordId: string; resultLabel: string } {
  const match = key.match(/^record_(.+)_result$/);
  if (match && match[1]) {
    return {
      recordId: match[1],
      resultLabel: "result",
    };
  }
  return {
    recordId: key,
    resultLabel: "result",
  };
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

function buildDeclarationSelectionKey(declarationId: string, createdAt: string, sourceIndex: number): string {
  return `${declarationId}::${createdAt}::${sourceIndex}`;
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

function toStringValue(record: Record<string, unknown>, field: string): string {
  return String(record[field] ?? "");
}

function getObjectEntries(value: unknown): readonly [string, unknown][] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [];
  }
  return Object.entries(value as Record<string, unknown>);
}

function buildDeclarationEntries(records: readonly Record<string, unknown>[]): readonly DeclarationEntry[] {
  return records.map((record, sourceIndex) => {
    const declarationId = String(record["declaration_id"] ?? "");
    const createdAt = String(record["created_at"] ?? "");
    const importerId = String(record["importer_id"] ?? "");
    const productCategory = String(record["product_category"] ?? "");
    const methodologySummary = String(record["methodology_summary"] ?? "");
    return {
      record,
      sourceIndex,
      declarationId,
      createdAt,
      importerId,
      productCategory,
      methodologySummary,
      selectionKey: buildDeclarationSelectionKey(declarationId, createdAt, sourceIndex),
    };
  });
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

interface DeclarationViewerProps {
  preselectedCalculationId?: string | null;
}

export function DeclarationViewer({ preselectedCalculationId }: DeclarationViewerProps): React.ReactElement {
  const api = useApi();
  const [records, setRecords] = useState<readonly Record<string, unknown>[]>([]);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [calculations, setCalculations] = useState<readonly Record<string, unknown>[]>([]);
  const [selectedCalculationId, setSelectedCalculationId] = useState("");
  const [declarationId, setDeclarationId] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [supersedesRecordId, setSupersedesRecordId] = useState("");
  const [supersededAt, setSupersededAt] = useState("");
  const [importerId, setImporterId] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [methodologySummary, setMethodologySummary] = useState("");
  const [assumptionItems, setAssumptionItems] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const [listQuery, setListQuery] = useState("");
  const [listMethodologyFilter, setListMethodologyFilter] = useState("all");
  const [listCategoryFilter, setListCategoryFilter] = useState("all");
  const [listChunkSize, setListChunkSize] = useState<ChunkSize>(10);
  const [listPage, setListPage] = useState(0);

  const [selectedDeclSelectionKey, setSelectedDeclSelectionKey] = useState<string | null>(null);
  const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>("list");
  const [detailRawExpanded, setDetailRawExpanded] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return 1024;
    }
    return window.innerWidth;
  });

  const refreshRecords = useCallback(async () => {
    setSourceSyncState((prev) => (prev === "ready" ? prev : "loading"));
    try {
      const next = await api.getAllDeclarations();
      setRecords(Array.isArray(next) ? next : []);
      setSourceSyncState("ready");
    } catch {
      setSourceSyncState("error");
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

  useEffect(() => {
    void refreshRecords();
    void refreshCalculations();
  }, [refreshRecords, refreshCalculations]);

  useEffect(() => {
    const onCreated = () => { void refreshRecords(); };
    const onRuntimeUpdate = () => { void refreshRecords(); };
    window.addEventListener("declaration-created", onCreated);
    window.addEventListener("demo-runtime-state-updated", onRuntimeUpdate);
    return () => {
      window.removeEventListener("declaration-created", onCreated);
      window.removeEventListener("demo-runtime-state-updated", onRuntimeUpdate);
    };
  }, [refreshRecords]);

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
    if (preselectedCalculationId == null) {
      return;
    }
    const exists = calculations.some((c) => String(c["calculation_id"]) === preselectedCalculationId);
    if (exists) {
      setSelectedCalculationId(preselectedCalculationId);
    }
  }, [preselectedCalculationId, calculations]);

  useEffect(() => {
    setListPage(0);
    setSelectedDeclSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  }, [listQuery, listMethodologyFilter, listCategoryFilter, listChunkSize]);

  const entries = useMemo(() => buildDeclarationEntries(records), [records]);

  const methodologyFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.methodologySummary) {
        next.add(entry.methodologySummary);
      }
    });
    return Array.from(next);
  }, [entries]);

  const categoryFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.productCategory) {
        next.add(entry.productCategory);
      }
    });
    return Array.from(next);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (listMethodologyFilter !== "all" && entry.methodologySummary !== listMethodologyFilter) {
        return false;
      }
      if (listCategoryFilter !== "all" && entry.productCategory !== listCategoryFilter) {
        return false;
      }
      return includesQuery(
        [
          entry.declarationId,
          entry.importerId,
          entry.productCategory,
          entry.createdAt,
          entry.methodologySummary,
          entry.record["calculation_run_id"],
          entry.record["supersedes_record_id"],
          entry.record["superseded_at"],
        ],
        listQuery,
      );
    });
  }, [entries, listMethodologyFilter, listCategoryFilter, listQuery]);

  const listChunk = useMemo(
    () => resolveChunk(filteredEntries, listChunkSize, listPage),
    [filteredEntries, listChunkSize, listPage],
  );

  useEffect(() => {
    if (listChunk.safePage !== listPage) {
      setListPage(listChunk.safePage);
      setSelectedDeclSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.safePage, listPage]);

  useEffect(() => {
    if (!selectedDeclSelectionKey) {
      return;
    }
    const hasSelection = entries.some((entry) => entry.selectionKey === selectedDeclSelectionKey);
    if (!hasSelection) {
      setSelectedDeclSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [entries, selectedDeclSelectionKey]);

  useEffect(() => {
    if (!selectedDeclSelectionKey) {
      return;
    }
    const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedDeclSelectionKey);
    if (!hasVisibleSelection) {
      setSelectedDeclSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.pageRows, selectedDeclSelectionKey]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedDeclSelectionKey]);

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
    if (!isSplitView && mobileScreenMode === "detail" && !selectedDeclSelectionKey) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedDeclSelectionKey]);

  const selectedEntry = selectedDeclSelectionKey
    ? entries.find((entry) => entry.selectionKey === selectedDeclSelectionKey) ?? null
    : null;

  const handleGenerateDeclaration = useCallback(async () => {
    try {
      setStatus(null);
      const selectedCalculation = calculations.find((c) => String(c["calculation_id"]) === selectedCalculationId);
      if (!selectedCalculation) {
        setStatus("SELECT A SOURCE CALCULATION");
        return;
      }
      if (!declarationId || !createdAt || !importerId || !productCategory || !methodologySummary) {
        setStatus("ALL REQUIRED FIELDS MUST BE PROVIDED");
        return;
      }
      await api.generateDeclaration({
        calculation_run: selectedCalculation,
        declaration_id: declarationId,
        created_at: createdAt,
        supersedes_record_id: supersedesRecordId || null,
        superseded_at: supersededAt || null,
        importer_id: importerId,
        product_category: productCategory,
        methodology_summary: methodologySummary,
        assumptions_summary: assumptionItems,
      });
      setStatus(null);
      setDeclarationId("");
      setCreatedAt("");
      setSupersedesRecordId("");
      setSupersededAt("");
      setImporterId("");
      setProductCategory("");
      setMethodologySummary("");
      setAssumptionItems([]);
      setSelectedCalculationId("");
      await refreshRecords();
      window.dispatchEvent(new CustomEvent("declaration-created"));
    } catch {
      setStatus("REQUEST FAILED");
    }
  }, [
    api,
    assumptionItems,
    calculations,
    createdAt,
    supersedesRecordId,
    supersededAt,
    declarationId,
    importerId,
    methodologySummary,
    productCategory,
    refreshRecords,
    selectedCalculationId,
  ]);

  const handleSelectEntry = (selectionKey: string): void => {
    setSelectedDeclSelectionKey(selectionKey);
    setDetailRawExpanded(false);
    if (!isSplitView) {
      setMobileScreenMode("detail");
    }
  };

  const handleCloseDetail = (): void => {
    setSelectedDeclSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleChunkSizeChange = (nextSize: ChunkSize): void => {
    if (listChunkSize === nextSize) {
      return;
    }
    setListChunkSize(nextSize);
    setListPage(0);
    setSelectedDeclSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handlePrevPage = (): void => {
    setListPage((prev) => Math.max(0, prev - 1));
    setSelectedDeclSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleNextPage = (): void => {
    setListPage((prev) => Math.min(listChunk.pageCount - 1, prev + 1));
    setSelectedDeclSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const summaryRows = listChunk.pageRows.map((entry) => {
    const isActive = selectedDeclSelectionKey === entry.selectionKey;
    const rowBaseStyle: React.CSSProperties = isMobileViewport
      ? {
        ...SUMMARY_ROW,
        gridTemplateColumns: "1fr",
        alignItems: "start",
        minHeight: "72px",
      }
      : SUMMARY_ROW;
    const rowStyle = isActive ? { ...rowBaseStyle, ...SUMMARY_ROW_ACTIVE } : rowBaseStyle;
    const displayLabel = `${compactIdentifier(entry.declarationId || `row-${entry.sourceIndex + 1}`)} · Row ${String(entry.sourceIndex + 1).padStart(2, "0")}`;

    const summaryMetaRows = isMobileViewport
      ? [
        `Importer ${entry.importerId}`,
        `Category ${entry.productCategory}`,
        `Created ${entry.createdAt}`,
      ]
      : [
        `importer_id ${entry.importerId}`,
        `product_category ${entry.productCategory}`,
        `created_at ${entry.createdAt}`,
        `SOURCE: CALCULATION ENGINE`,
      ];

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: rowStyle,
        className: "decl-summary-row",
        "data-decl-selection-key": entry.selectionKey,
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: spacing[1], minWidth: 0 } },
        React.createElement("div", { style: SUMMARY_TITLE }, displayLabel),
        React.createElement("div", { style: { ...SUMMARY_META_ITEM, color: colors.ink } }, `RAW declaration_id ${entry.declarationId}`),
        React.createElement(
          "div",
          { style: isMobileViewport ? SUMMARY_META_MOBILE : SUMMARY_META, className: "decl-summary-meta" },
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
          "aria-label": `open-decl-detail-${entry.selectionKey}`,
          "data-decl-trigger-key": entry.selectionKey,
        },
        "Inspect",
      ),
    );
  });

  const detailFieldKeys = selectedEntry
    ? [
      ...DETAIL_PRIORITY_FIELDS,
      ...Object.keys(selectedEntry.record).filter(
        (fieldKey) => !DETAIL_PRIORITY_FIELDS.includes(fieldKey as typeof DETAIL_PRIORITY_FIELDS[number]) &&
          fieldKey !== "assumptions_summary" &&
          fieldKey !== "declared_inputs" &&
          fieldKey !== "computed_outputs" &&
          fieldKey !== "methodology_summary",
      ),
    ]
    : [];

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
        className: isNarrowMobileDetailLayout ? "decl-detail-grid decl-detail-grid-mobile-single-column" : "decl-detail-grid",
      },
      ...(isNarrowMobileDetailLayout
        ? [
          React.createElement(
            "div",
            { key: "detail-group-primary", style: DETAIL_GROUP_PRIMARY },
            ...detailFieldKeysForNarrowMobile.slice(0, DETAIL_PRIORITY_FIELDS.length).map((fieldKey) => React.createElement(
              "div",
              { key: fieldKey, style: DETAIL_ROW_NARROW },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
              React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
            )),
          ),
          React.createElement(
            "div",
            { key: "detail-group-secondary", style: DETAIL_GROUP_SECONDARY },
            ...detailFieldKeysForNarrowMobile.slice(DETAIL_PRIORITY_FIELDS.length).map((fieldKey) => React.createElement(
              "div",
              { key: fieldKey, style: DETAIL_ROW_NARROW },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
              React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
            )),
          ),
        ]
        : detailFieldKeys.map((fieldKey) => React.createElement(
          "div",
          { key: fieldKey, style: DETAIL_ROW },
          React.createElement("div", { style: LABEL }, formatDisplayLabel(fieldKey)),
          React.createElement("div", { style: VALUE }, toDisplayValue(selectedEntry.record[fieldKey])),
        ))),
    )
    : null;

  const selectedAssumptions = selectedEntry && Array.isArray(selectedEntry.record["assumptions_summary"])
    ? selectedEntry.record["assumptions_summary"]
    : [];
  const selectedDeclaredInputs = selectedEntry ? getObjectEntries(selectedEntry.record["declared_inputs"]) : [];
  const selectedAggregatedValues = selectedEntry ? extractAggregatedValues(selectedEntry.record) : [];

  const detailSurface = selectedEntry
    ? React.createElement(
      "div",
      { id: "decl-detail-surface", style: SURFACE_FRAME },
      React.createElement(
        "div",
        { style: SURFACE_HEAD },
        React.createElement(
          "div",
          { style: { minWidth: 0, ...TOKEN_WRAP } },
          React.createElement("div", { style: SURFACE_TITLE }, `Selected ${compactIdentifier(selectedEntry.declarationId || `row-${selectedEntry.sourceIndex + 1}`)}`),
          React.createElement("div", { style: { ...VALUE, fontSize: typography.fontSize.xs, color: colors.inkMute } }, `RAW declaration_id ${selectedEntry.declarationId}`),
        ),
        React.createElement(
          "div",
          {
            style: isNarrowMobileDetailLayout
              ? { display: "flex", flexDirection: "column", alignItems: "stretch", gap: spacing[1], width: "100%" }
              : { display: "flex", alignItems: "center", gap: spacing[1], flexWrap: "wrap" },
            className: "decl-detail-actions",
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
      detailCoreGrid,
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Methodology Summary"),
        React.createElement("div", { style: isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE }, selectedEntry.methodologySummary),
      ),
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Assumptions Summary"),
        selectedAssumptions.length > 0
          ? React.createElement(
            "div",
            {
              style: isNarrowMobileDetailLayout
                ? NARROW_CHIP_STACK
                : { display: "flex", flexDirection: "column", gap: spacing[1], minWidth: 0 },
            },
            ...selectedAssumptions.map((item, index) => React.createElement(
              "span",
              { key: `${selectedEntry.selectionKey}/assumption/${index}`, style: TAG },
              String(item),
            )),
          )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Declared Inputs"),
        selectedDeclaredInputs.length > 0
          ? isNarrowMobileDetailLayout
            ? React.createElement(
              "div",
              { style: NARROW_STACK, className: "decl-narrow-input-values-stack" },
              ...selectedDeclaredInputs.map(([key, value]) => React.createElement(
                "div",
                { key, style: NARROW_KEY_VALUE_BLOCK },
                React.createElement("div", { style: LABEL_COMPACT }, key),
                React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(value)),
              )),
            )
            : React.createElement(
              "div",
              { style: DETAIL_GRID },
              ...selectedDeclaredInputs.map(([key, value]) => React.createElement(
                "div",
                { key, style: DETAIL_ROW },
                React.createElement("div", { style: LABEL }, key),
                React.createElement("div", { style: VALUE }, toDisplayValue(value)),
              )),
            )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Aggregated Values"),
        selectedAggregatedValues.length > 0
          ? isNarrowMobileDetailLayout
            ? React.createElement(
              "div",
              {
                style: { display: "grid", gridTemplateColumns: "1fr", gap: spacing[2], minWidth: 0 },
                className: "decl-aggregated-grid",
              },
              ...selectedAggregatedValues.map((av, index) => {
                const parsed = parseAggregatedRecordKey(av.key);
                return React.createElement(
                  "div",
                  { key: `${selectedEntry.selectionKey}/computed/${index}`, style: AGGREGATED_BLOCK, className: "dvv-aggregated-block" },
                  React.createElement(
                    "div",
                    { style: AGGREGATED_STACK },
                    React.createElement("div", { style: LABEL_COMPACT }, "Record"),
                    React.createElement("div", { style: VALUE_COMPACT }, parsed.recordId),
                  ),
                  React.createElement(
                    "div",
                    { style: AGGREGATED_STACK },
                    React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(parsed.resultLabel)),
                    React.createElement("div", { style: VALUE_COMPACT }, av.value),
                  ),
                );
              }),
            )
            : React.createElement(
              "div",
              {
                style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: spacing[2], minWidth: 0 },
                className: "dvv-grid-2",
              },
              ...selectedAggregatedValues.map((av, index) => {
                const parsed = parseAggregatedRecordKey(av.key);
                return React.createElement(
                  "div",
                  { key: `${selectedEntry.selectionKey}/computed/${index}`, style: AGGREGATED_BLOCK, className: "dvv-aggregated-block" },
                  React.createElement(
                    "div",
                    { style: AGGREGATED_STACK },
                    React.createElement("div", { style: LABEL }, "Record"),
                    React.createElement("div", { style: ID_VALUE }, parsed.recordId),
                  ),
                  React.createElement(
                    "div",
                    { style: AGGREGATED_STACK },
                    React.createElement("div", { style: LABEL }, formatDisplayLabel(parsed.resultLabel)),
                    React.createElement("div", { style: VALUE }, av.value),
                  ),
                );
              }),
            )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      React.createElement(
        "div",
        {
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
      detailRawExpanded && React.createElement("pre", { style: PRE, "data-decl-raw-payload": "true" }, JSON.stringify(selectedEntry.record, null, 2)),
    )
    : React.createElement(
      "div",
      { id: "decl-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_TITLE }, "Declaration Detail"),
      React.createElement("div", { style: EMPTY_TEXT }, "Select a declaration output to view details"),
    );

  const listSurface = React.createElement(
    "div",
    { id: "decl-master-surface", style: SURFACE_FRAME },
    React.createElement(
      "div",
      {
        style: isMobileViewport
          ? { ...SURFACE_HEAD, flexDirection: "column", alignItems: "flex-start", gap: spacing[1] }
          : SURFACE_HEAD,
      },
      React.createElement("div", { style: SURFACE_TITLE }, "Declaration Master List"),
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
        className: "decl-filter-bar",
      },
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "LOCAL DECLARATION SEARCH"),
        React.createElement("input", {
          value: listQuery,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          placeholder: "search by declaration/importer/category/methodology",
          style: INPUT,
          "aria-label": "local-declaration-search",
        }),
      ),
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "METHODOLOGY FILTER"),
        React.createElement(
          "select",
          {
            value: listMethodologyFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListMethodologyFilter(e.target.value),
            style: SELECT,
            "aria-label": "local-declaration-methodology-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...methodologyFilterOptions.map((option) => React.createElement("option", { key: option, value: option }, option)),
        ),
      ),
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CATEGORY FILTER"),
        React.createElement(
          "select",
          {
            value: listCategoryFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListCategoryFilter(e.target.value),
            style: SELECT,
            "aria-label": "local-declaration-category-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...categoryFilterOptions.map((option) => React.createElement("option", { key: option, value: option }, option)),
        ),
      ),
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CHUNK SIZE"),
        renderChunkControls("decl-list", listChunkSize, isMobileViewport, handleChunkSizeChange),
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
            "aria-label": "decl-page-prev",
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
            "aria-label": "decl-page-next",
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
    { style: SCREEN_HEAD, className: "decl-screen-head" },
    React.createElement(
      "div",
      null,
      React.createElement(
        "div",
        { style: EYEBROW },
        React.createElement("span", { style: EYEBROW_NUM }, "03"),
        "Declarations",
      ),
      React.createElement("h1", { style: SCREEN_TITLE }, "DECLARATIONS"),
    ),
    React.createElement(
      "div",
      { style: META },
      React.createElement(
        "div",
        { className: "decl-meta-signals" },
        React.createElement("div", { style: SIGNAL }, "OUTPUT"),
      ),
      React.createElement("div", null, `Count ${records.length}`),
      React.createElement("div", null, `Visible ${filteredEntries.length}`),
      React.createElement("div", null, `Selection ${selectedEntry ? "active" : "none"}`),
      React.createElement("div", null, `Sync ${sourceSyncState}`),
    ),
  );

  const generateSection = React.createElement(
    SectionAny,
    { title: "GENERATE DECLARATION" },
    React.createElement(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
      React.createElement(
        "div",
        { style: FIELD_ROW },
        React.createElement("div", { style: LABEL }, "SOURCE CALCULATION"),
        React.createElement(
          "select",
          {
            style: SELECT,
            value: selectedCalculationId,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedCalculationId(e.target.value),
          },
          React.createElement("option", { value: "" }, "-- select calculation --"),
          ...calculations.map((c, i) => React.createElement("option", { key: i, value: String(c["calculation_id"] ?? "") }, String(c["calculation_id"] ?? ""))),
        ),
      ),
      React.createElement(
        "div",
        { style: GEN_GRID_3, className: "decl-gen-grid-3" },
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "declaration_id"),
          React.createElement("input", {
            style: INPUT,
            value: declarationId,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDeclarationId(e.target.value),
          }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "created_at"),
          React.createElement("input", {
            style: INPUT,
            value: createdAt,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCreatedAt(e.target.value),
          }),
        ),
        React.createElement("label", { style: FIELD_ROW },
          React.createElement("span", { style: LABEL }, "Predecessor ID"),
          React.createElement("input", { style: INPUT, value: supersedesRecordId, onChange: (event: React.ChangeEvent<HTMLInputElement>) => setSupersedesRecordId(event.target.value) }),
        ),
        React.createElement("label", { style: FIELD_ROW },
          React.createElement("span", { style: LABEL }, "Correction timestamp (UTC)"),
          React.createElement("input", { style: INPUT, value: supersededAt, placeholder: "YYYY-MM-DDTHH:mm:ssZ", onChange: (event: React.ChangeEvent<HTMLInputElement>) => setSupersededAt(event.target.value) }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "importer_id"),
          React.createElement("input", {
            style: INPUT,
            value: importerId,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setImporterId(e.target.value),
          }),
        ),
      ),
      React.createElement(
        "div",
        { style: GEN_GRID_3, className: "decl-gen-grid-3" },
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "product_category"),
          React.createElement("input", {
            style: INPUT,
            value: productCategory,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setProductCategory(e.target.value),
          }),
        ),
        React.createElement(
          "div",
          { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "methodology_summary"),
          React.createElement("input", {
            style: INPUT,
            value: methodologySummary,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setMethodologySummary(e.target.value),
          }),
        ),
      ),
      React.createElement("div", { style: { ...LABEL, marginTop: spacing[2] } }, "ASSUMPTIONS SUMMARY"),
      ...assumptionItems.map((item, idx) => React.createElement(
        "div",
        {
          key: idx,
          style: { display: "flex", gap: spacing[2], alignItems: "center", minWidth: 0 },
          className: "decl-assumption-row",
        },
        React.createElement("textarea", {
          style: { ...INPUT, flex: 1, height: "64px", resize: "vertical" as const },
          value: item,
          onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            const next = [...assumptionItems];
            next[idx] = e.target.value;
            setAssumptionItems(next);
          },
        }),
        React.createElement(
          "button",
          {
            type: "button",
            style: BTN_SECONDARY_TEXT,
            onClick: () => {
              const next = [...assumptionItems];
              next.splice(idx, 1);
              setAssumptionItems(next);
            },
          },
          "Remove",
        ),
      )),
      React.createElement(
        "button",
        {
          type: "button",
          style: BTN_SECONDARY_TEXT,
          onClick: () => setAssumptionItems([...assumptionItems, ""]),
        },
        "+ Add Assumption Row",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          style: BTN_PRIMARY,
          onClick: handleGenerateDeclaration,
        },
        "Generate Declaration",
      ),
    ),
  );

  return React.createElement(
    "div",
    { style: CONTAINER },
    React.createElement("style", null, RESPONSIVE_CSS),
    headerEl,
    generateSection,
    status && React.createElement("div", { style: STATUS_LINE }, status),
    React.createElement(
      SectionAny,
      {
        title: "Declaration Navigation",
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
