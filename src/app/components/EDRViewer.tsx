import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, spacing, borderRadius, typography } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type MobileScreenMode = "list" | "detail";

type EdrEntry = {
  readonly record: Record<string, unknown>;
  readonly sourceIndex: number;
  readonly recordId: string;
  readonly declarationTimestamp: string;
  readonly sourceType: string;
  readonly selectionKey: string;
};

const CHUNK_OPTIONS = [10, 25, 50] as const;
const TABLET_SPLIT_MIN_WIDTH = 880;
const NARROW_MOBILE_MAX_WIDTH = 479;
const DETAIL_FIELD_ORDER = [
  "record_id",
  "importer_id",
  "supplier_id",
  "product_category",
  "declared_value",
  "declared_unit",
  "declared_source_type",
  "declared_emission_factor",
  "declared_emission_factor_unit",
  "declared_emission_factor_source",
  "declared_result_unit",
  "declaration_timestamp",
  "supersedes_record_id",
  "superseded_at",
] as const;
const MOBILE_DETAIL_PRIORITY_FIELDS = [
  "record_id",
  "declared_value",
  "declared_unit",
  "declaration_timestamp",
  "declared_source_type",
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

const CONTAINER: React.CSSProperties = {
  maxWidth: "100%",
  width: "100%",
  minWidth: 0,
};

const SCREEN_HEAD: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "var(--edr-head-columns, minmax(0, 1fr) auto)" as React.CSSProperties["gridTemplateColumns"],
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
  fontSize: "var(--edr-title-size, 26px)",
  lineHeight: "1.12",
  fontWeight: 600,
  letterSpacing: typography.letterSpacing.tight,
  margin: 0,
  color: colors.ink,
  fontFamily: typography.fontFamily.sans,
  whiteSpace: "normal" as const,
  overflowWrap: "normal",
  wordBreak: "normal" as const,
  hyphens: "none" as const,
  minWidth: 0,
};

const META: React.CSSProperties = {
  textAlign: "var(--edr-meta-align, right)" as React.CSSProperties["textAlign"],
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
  gridTemplateColumns: "minmax(0, 1.55fr) minmax(180px, 1fr) minmax(170px, 1fr)",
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
  overflowWrap: "break-word",
  wordBreak: "normal" as const,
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
};

const EMPTY_TEXT: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  ...TOKEN_WRAP,
};

const RESPONSIVE_CSS = `
.edr-screen-head {
  --edr-title-size: 26px;
  --edr-meta-align: right;
  --edr-head-columns: minmax(0, 1fr) auto;
}
.edr-meta-signals {
  display: flex;
  gap: ${spacing[2]};
  justify-content: flex-end;
  flex-wrap: wrap;
}
.edr-summary-row {
  min-height: 78px;
}
@media (max-width: 1023px) {
  .edr-meta-signals {
    justify-content: flex-start;
  }
}
@media (max-width: 767px) {
  .edr-screen-head {
    --edr-head-columns: 1fr;
    gap: ${spacing[2]};
    --edr-title-size: 20px;
    --edr-meta-align: left;
  }
  .edr-meta-signals { justify-content: flex-start; }
}
`;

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

function buildEdrSelectionKey(recordId: string, declarationTimestamp: string, sourceIndex: number): string {
  return `${recordId}::${declarationTimestamp}::${sourceIndex}`;
}

function compactIdentifier(value: string): string {
  const normalized = String(value ?? "");
  if (normalized.length <= 18) {
    return normalized;
  }
  return `${normalized.slice(0, 8)}...${normalized.slice(-4)}`;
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

function buildEntries(records: readonly Record<string, unknown>[]): readonly EdrEntry[] {
  return records.map((record, sourceIndex) => {
    const recordId = String(record["record_id"] ?? "");
    const declarationTimestamp = String(record["declaration_timestamp"] ?? "");
    const sourceType = String(record["declared_source_type"] ?? "");
    return {
      record,
      sourceIndex,
      recordId,
      declarationTimestamp,
      sourceType,
      selectionKey: buildEdrSelectionKey(recordId, declarationTimestamp, sourceIndex),
    };
  });
}

function renderChunkControls(
  keyPrefix: string,
  chunkSize: number,
  isMobileViewport: boolean,
  onChunkSizeChange: (value: number) => void,
): React.ReactElement {
  const controlsStackStyle: React.CSSProperties = isMobileViewport
    ? { display: "flex", alignItems: "stretch", gap: spacing[1], width: "100%", minWidth: 0 }
    : { display: "flex", alignItems: "center", gap: spacing[1] };
  const controlButtonStyle = (value: number): React.CSSProperties => ({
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

export function EDRViewer(): React.ReactElement {
  const api = useApi();
  const [records, setRecords] = useState<readonly Record<string, unknown>[]>([]);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [listQuery, setListQuery] = useState("");
  const [listSourceFilter, setListSourceFilter] = useState("all");
  const [listChunkSize, setListChunkSize] = useState<number>(10);
  const [listPage, setListPage] = useState(0);

  const [selectedEdrSelectionKey, setSelectedEdrSelectionKey] = useState<string | null>(null);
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
      const next = await api.getAllEdrs();
      setRecords(Array.isArray(next) ? next : []);
      setSourceSyncState("ready");
    } catch {
      setSourceSyncState("error");
    }
  }, [api]);

  useEffect(() => {
    void refreshRecords();
  }, [refreshRecords]);

  useEffect(() => {
    const onCreated = () => { void refreshRecords(); };
    const onRuntimeUpdate = () => { void refreshRecords(); };
    window.addEventListener("edr-record-created", onCreated);
    window.addEventListener("demo-runtime-state-updated", onRuntimeUpdate);
    return () => {
      window.removeEventListener("edr-record-created", onCreated);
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
    setListPage(0);
    setSelectedEdrSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  }, [listQuery, listSourceFilter, listChunkSize]);

  const entries = useMemo(() => buildEntries(records), [records]);

  const sourceFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.sourceType) {
        next.add(entry.sourceType);
      }
    });
    return Array.from(next);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (listSourceFilter !== "all" && entry.sourceType !== listSourceFilter) {
        return false;
      }
      return includesQuery(
        [
          entry.recordId,
          entry.declarationTimestamp,
          entry.sourceType,
          entry.record["importer_id"],
          entry.record["supplier_id"],
          entry.record["declared_value"],
          entry.record["declared_unit"],
          entry.record["declared_emission_factor"],
          entry.record["declared_emission_factor_unit"],
          entry.record["declared_emission_factor_source"],
          entry.record["declared_result_unit"],
          entry.record["supersedes_record_id"],
          entry.record["superseded_at"],
          entry.record["product_category"],
        ],
        listQuery,
      );
    });
  }, [entries, listSourceFilter, listQuery]);

  const listChunk = useMemo(
    () => resolveChunk(filteredEntries, listChunkSize, listPage),
    [filteredEntries, listChunkSize, listPage],
  );

  useEffect(() => {
    if (listChunk.safePage !== listPage) {
      setListPage(listChunk.safePage);
      setSelectedEdrSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.safePage, listPage]);

  useEffect(() => {
    if (!selectedEdrSelectionKey) {
      return;
    }
    const hasSelection = entries.some((entry) => entry.selectionKey === selectedEdrSelectionKey);
    if (!hasSelection) {
      setSelectedEdrSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [entries, selectedEdrSelectionKey]);

  useEffect(() => {
    if (!selectedEdrSelectionKey) {
      return;
    }
    const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedEdrSelectionKey);
    if (!hasVisibleSelection) {
      setSelectedEdrSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.pageRows, selectedEdrSelectionKey]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedEdrSelectionKey]);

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
    if (!isSplitView && mobileScreenMode === "detail" && !selectedEdrSelectionKey) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedEdrSelectionKey]);

  const selectedEntry = selectedEdrSelectionKey
    ? entries.find((entry) => entry.selectionKey === selectedEdrSelectionKey) ?? null
    : null;

  const handleSelectEntry = (selectionKey: string): void => {
    setSelectedEdrSelectionKey(selectionKey);
    setDetailRawExpanded(false);
    if (!isSplitView) {
      setMobileScreenMode("detail");
    }
  };

  const handleCloseDetail = (): void => {
    setSelectedEdrSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleChunkSizeChange = (nextSize: number): void => {
    if (listChunkSize === nextSize) {
      return;
    }
    setListChunkSize(nextSize);
    setListPage(0);
    setSelectedEdrSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handlePrevPage = (): void => {
    setListPage((prev) => Math.max(0, prev - 1));
    setSelectedEdrSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleNextPage = (): void => {
    setListPage((prev) => Math.min(listChunk.pageCount - 1, prev + 1));
    setSelectedEdrSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const summaryRows = listChunk.pageRows.map((entry) => {
    const isActive = selectedEdrSelectionKey === entry.selectionKey;
    const rowBaseStyle: React.CSSProperties = isMobileViewport
      ? {
        ...SUMMARY_ROW,
        gridTemplateColumns: "1fr",
        alignItems: "start",
        minHeight: "72px",
      }
      : SUMMARY_ROW;
    const rowStyle = isActive ? { ...rowBaseStyle, ...SUMMARY_ROW_ACTIVE } : rowBaseStyle;
    const displayLabel = `${compactIdentifier(entry.recordId || `row-${entry.sourceIndex + 1}`)} · Row ${String(entry.sourceIndex + 1).padStart(2, "0")}`;
    const summaryMetaRows = isMobileViewport
      ? [
        `Value ${String(entry.record["declared_value"] ?? "")} ${String(entry.record["declared_unit"] ?? "")}`,
        `Timestamp ${entry.declarationTimestamp}`,
        `Source ${entry.sourceType || ""}`,
      ]
      : [
        `Importer ${String(entry.record["importer_id"] ?? "")}`,
        `Supplier ${String(entry.record["supplier_id"] ?? "")}`,
        `Value ${String(entry.record["declared_value"] ?? "")} ${String(entry.record["declared_unit"] ?? "")}`,
        `Emission ${String(entry.record["declared_emission_factor"] ?? "")} ${String(entry.record["declared_emission_factor_unit"] ?? "")}`,
        `Timestamp ${entry.declarationTimestamp}`,
        `Source ${entry.sourceType || ""}`,
      ];

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: rowStyle,
        className: "edr-summary-row",
        "data-edr-selection-key": entry.selectionKey,
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: spacing[1], minWidth: 0 } },
        React.createElement("div", { style: SUMMARY_TITLE }, displayLabel),
        React.createElement("div", { style: { ...SUMMARY_META_ITEM, color: colors.ink } }, `RAW record_id ${entry.recordId}`),
        React.createElement(
          "div",
          { style: isMobileViewport ? SUMMARY_META_MOBILE : SUMMARY_META, className: "edr-summary-meta" },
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
          "aria-label": `open-detail-${entry.selectionKey}`,
          "data-edr-trigger-key": entry.selectionKey,
        },
        "Inspect",
      ),
    );
  });

  const detailFieldKeys = selectedEntry
    ? [
      ...DETAIL_FIELD_ORDER,
      ...Object.keys(selectedEntry.record).filter(
        (fieldKey) => !DETAIL_FIELD_ORDER.includes(fieldKey as typeof DETAIL_FIELD_ORDER[number]),
      ),
    ]
    : [];

  const detailFieldKeysForNarrowMobile = selectedEntry
    ? [
      ...MOBILE_DETAIL_PRIORITY_FIELDS.filter((fieldKey) => detailFieldKeys.includes(fieldKey)),
      ...detailFieldKeys.filter((fieldKey) => !MOBILE_DETAIL_PRIORITY_FIELDS.includes(fieldKey as typeof MOBILE_DETAIL_PRIORITY_FIELDS[number])),
    ]
    : [];

  const isNarrowMobileDetailLayout = isNarrowMobileViewport && !isSplitView;
  const detailOrderedFieldKeys = isNarrowMobileDetailLayout ? detailFieldKeysForNarrowMobile : detailFieldKeys;
  const detailPrimaryFieldSet = new Set<string>(MOBILE_DETAIL_PRIORITY_FIELDS);

  const detailFields = selectedEntry
    ? React.createElement(
      "div",
      {
        style: isNarrowMobileDetailLayout ? DETAIL_GRID_NARROW : DETAIL_GRID,
        className: isNarrowMobileDetailLayout ? "edr-detail-grid edr-detail-grid-mobile-single-column" : "edr-detail-grid",
      },
      ...(isNarrowMobileDetailLayout
        ? [
          React.createElement(
            "div",
            { key: "detail-group-priority", style: DETAIL_GROUP_PRIMARY },
            ...detailOrderedFieldKeys
              .filter((fieldKey) => detailPrimaryFieldSet.has(fieldKey))
              .map((fieldKey) => React.createElement(
                "div",
                { key: fieldKey, style: DETAIL_ROW_NARROW },
                React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
                React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
              )),
          ),
          React.createElement(
            "div",
            { key: "detail-group-secondary", style: DETAIL_GROUP_SECONDARY },
            ...detailOrderedFieldKeys
              .filter((fieldKey) => !detailPrimaryFieldSet.has(fieldKey))
              .map((fieldKey) => React.createElement(
                "div",
                { key: fieldKey, style: DETAIL_ROW_NARROW },
                React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(fieldKey)),
                React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(selectedEntry.record[fieldKey])),
              )),
          ),
        ]
        : detailOrderedFieldKeys.map((fieldKey) => React.createElement(
          "div",
          { key: fieldKey, style: DETAIL_ROW },
          React.createElement("div", { style: LABEL }, formatDisplayLabel(fieldKey)),
          React.createElement("div", { style: VALUE }, toDisplayValue(selectedEntry.record[fieldKey])),
        ))),
    )
    : null;

  const detailSurface = selectedEntry
    ? React.createElement(
      "div",
      { id: "edr-detail-surface", style: SURFACE_FRAME },
      React.createElement(
        "div",
        { style: SURFACE_HEAD },
        React.createElement(
          "div",
          { style: { minWidth: 0, ...TOKEN_WRAP } },
          React.createElement("div", { style: SURFACE_TITLE }, `Selected ${compactIdentifier(selectedEntry.recordId || `row-${selectedEntry.sourceIndex + 1}`)}`),
          React.createElement("div", { style: { ...VALUE, fontSize: typography.fontSize.xs, color: colors.inkMute } }, `RAW record_id ${selectedEntry.recordId}`),
        ),
        React.createElement(
          "div",
          {
            style: isNarrowMobileDetailLayout
              ? { display: "flex", flexDirection: "column", alignItems: "stretch", gap: spacing[1], width: "100%" }
              : { display: "flex", alignItems: "center", gap: spacing[1], flexWrap: "wrap" },
            className: "edr-detail-actions",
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
      detailFields,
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
      detailRawExpanded && React.createElement("pre", { style: PRE }, JSON.stringify(selectedEntry.record, null, 2)),
    )
    : React.createElement(
      "div",
      { id: "edr-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_TITLE }, "EDR Detail"),
      React.createElement("div", { style: EMPTY_TEXT }, "Select an EDR record to view details"),
    );

  const listSurface = React.createElement(
    "div",
    { id: "edr-master-surface", style: SURFACE_FRAME },
    React.createElement(
      "div",
      {
        style: isMobileViewport
          ? { ...SURFACE_HEAD, flexDirection: "column", alignItems: "flex-start", gap: spacing[1] }
          : SURFACE_HEAD,
      },
      React.createElement("div", { style: SURFACE_TITLE }, "EDR Master List"),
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
        className: "edr-filter-bar",
      },
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "LOCAL RECORD SEARCH"),
        React.createElement("input", {
          value: listQuery,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          placeholder: "search by record/importer/supplier/source/timestamp",
          style: INPUT,
          "aria-label": "local-edr-search",
        }),
      ),
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "SOURCE FILTER"),
        React.createElement(
          "select",
          {
            value: listSourceFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListSourceFilter(e.target.value),
            style: SELECT,
            "aria-label": "local-source-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...sourceFilterOptions.map((sourceType) => React.createElement("option", { key: sourceType, value: sourceType }, sourceType)),
        ),
      ),
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CHUNK SIZE"),
        renderChunkControls("edr-list", listChunkSize, isMobileViewport, handleChunkSizeChange),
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
            "aria-label": "edr-page-prev",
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
            "aria-label": "edr-page-next",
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

  return React.createElement(
    "div",
    { style: CONTAINER },
    React.createElement("style", null, RESPONSIVE_CSS),
    React.createElement(
      "header",
      { style: SCREEN_HEAD, className: "edr-screen-head" },
      React.createElement(
        "div",
        null,
        React.createElement(
          "div",
          { style: EYEBROW },
          React.createElement("span", { style: EYEBROW_NUM }, "02"),
          "Records",
        ),
        React.createElement("h1", { style: SCREEN_TITLE }, "EMISSIONS DATA RECORDS"),
      ),
      React.createElement(
        "div",
        { style: META },
        React.createElement(
          "div",
          { className: "edr-meta-signals" },
          React.createElement("div", { style: SIGNAL }, "INPUT"),
          React.createElement("div", { style: SIGNAL }, "REFERENCED"),
        ),
        React.createElement("div", null, `Count ${records.length}`),
        React.createElement("div", null, `Visible ${filteredEntries.length}`),
        React.createElement("div", null, `Selection ${selectedEntry ? "active" : "none"}`),
        React.createElement("div", null, `Sync ${sourceSyncState}`),
      ),
    ),
    React.createElement(
      SectionAny,
      {
        title: "EDR Navigation",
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
