import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type MobileScreenMode = "list" | "detail";
type ChunkSize = 10 | 25 | 50;

type CalculationEntry = {
  readonly record: Record<string, unknown>;
  readonly sourceIndex: number;
  readonly calculationId: string;
  readonly createdAt: string;
  readonly methodologyId: string;
  readonly selectionKey: string;
  readonly edrReferences: readonly string[];
};

const CHUNK_OPTIONS: readonly ChunkSize[] = [10, 25, 50] as const;
const TABLET_SPLIT_MIN_WIDTH = 880;
const NARROW_MOBILE_MAX_WIDTH = 479;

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
  gridTemplateColumns: "var(--calc-head-columns, minmax(0, 1fr) auto)" as React.CSSProperties["gridTemplateColumns"],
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
  fontSize: "var(--calc-title-size, 26px)",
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
  textAlign: "var(--calc-meta-align, right)" as React.CSSProperties["textAlign"],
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

const FILTER_BAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.6fr) minmax(170px, 1fr) minmax(170px, 1fr)",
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

const STEP_CARD: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper2,
  padding: spacing[2],
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
};

const STEP_CARD_NARROW: React.CSSProperties = {
  ...STEP_CARD,
  gap: spacing[2],
  padding: spacing[3],
};

const OUTPUT_BLOCK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  padding: spacing[2],
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper2,
  minWidth: 0,
};

const OUTPUT_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  minWidth: 0,
};

const OUTPUT_GRID: React.CSSProperties = {
  display: "grid",
  gap: spacing[2],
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
.calc-screen-head {
  --calc-title-size: 26px;
  --calc-meta-align: right;
  --calc-head-columns: minmax(0, 1fr) auto;
}
.calc-meta-signals {
  display: flex;
  gap: ${spacing[2]};
  justify-content: flex-end;
  flex-wrap: wrap;
}
.calc-summary-row {
  min-height: 78px;
}
.crv-numeric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${spacing[2]};
}
@media (max-width: 1023px) {
  .calc-meta-signals {
    justify-content: flex-start;
  }
}
@media (max-width: 767px) {
  .calc-screen-head {
    --calc-head-columns: 1fr;
    gap: ${spacing[2]};
    --calc-title-size: 20px;
    --calc-meta-align: left;
  }
  .calc-meta-signals { justify-content: flex-start; }
  .crv-numeric-grid {
    grid-template-columns: 1fr !important;
  }
}
`;

function collectIdsFromUnknownArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    ids.push(item);
  }
  return ids;
}

export function extractEdrReferences(record: Record<string, unknown>): string[] {
  const explicitIds = collectIdsFromUnknownArray(record["emissions_data_record_ids"]);
  if (explicitIds.length > 0) return explicitIds;

  const inputValues = record["input_values"];
  if (inputValues && typeof inputValues === "object" && inputValues !== null) {
    const iv = inputValues as Record<string, unknown>;
    const inputLevelIds = collectIdsFromUnknownArray(iv["emissions_data_record_ids"]);
    if (inputLevelIds.length > 0) return inputLevelIds;
    const legacyInputLevelIds = collectIdsFromUnknownArray(iv["edr_ids"]);
    if (legacyInputLevelIds.length > 0) return legacyInputLevelIds;
  }

  const steps = record["arithmetic_steps"];
  if (!Array.isArray(steps)) return [];

  const ids: string[] = [];
  const seen = new Set<string>();
  for (const step of steps) {
    if (!step || typeof step !== "object") continue;
    const inputs = (step as Record<string, unknown>)["inputs"];
    if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) continue;
    const inputRecord = inputs as Record<string, unknown>;
    const stepIds = collectIdsFromUnknownArray(inputRecord["emissions_data_record_ids"]);
    const stepLegacyIds = collectIdsFromUnknownArray(inputRecord["edr_ids"]);
    for (const id of [...stepIds, ...stepLegacyIds]) {
      if (seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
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

function buildCalculationSelectionKey(calculationId: string, createdAt: string, sourceIndex: number): string {
  return `${calculationId}::${createdAt}::${sourceIndex}`;
}

function formatNumericOutputs(record: Record<string, unknown>): { key: string; value: string }[] {
  const outputValues = record["output_values"];
  if (outputValues && typeof outputValues === "object" && outputValues !== null) {
    return Object.entries(outputValues as Record<string, unknown>).map(([k, v]) => ({
      key: k,
      value: typeof v === "number" ? v.toPrecision(6) : String(v),
    }));
  }
  return [];
}

function parseNumericOutputKey(key: string): { recordId: string; resultLabel: string } {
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

function buildCalculationEntries(records: readonly Record<string, unknown>[]): readonly CalculationEntry[] {
  return records.map((record, sourceIndex) => {
    const calculationId = String(record["calculation_id"] ?? "");
    const createdAt = String(record["created_at"] ?? "");
    const methodologyId = String(record["methodology_id"] ?? "");
    return {
      record,
      sourceIndex,
      calculationId,
      createdAt,
      methodologyId,
      selectionKey: buildCalculationSelectionKey(calculationId, createdAt, sourceIndex),
      edrReferences: extractEdrReferences(record),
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

interface CalculationRunViewerProps {
  onNavigateToDeclaration?: (calculationId: string) => void;
}

export function CalculationRunViewer({ onNavigateToDeclaration }: CalculationRunViewerProps): React.ReactElement {
  const api = useApi();
  const [availableEdrs, setAvailableEdrs] = useState<readonly Record<string, unknown>[]>([]);
  const [createStatus, setCreateStatus] = useState("");
  const [records, setRecords] = useState<readonly Record<string, unknown>[]>([]);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [listQuery, setListQuery] = useState("");
  const [listMethodologyFilter, setListMethodologyFilter] = useState("all");
  const [listChunkSize, setListChunkSize] = useState<ChunkSize>(10);
  const [listPage, setListPage] = useState(0);

  const [selectedCalcSelectionKey, setSelectedCalcSelectionKey] = useState<string | null>(null);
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
      const next = await api.getAllCalculations();
      setRecords(Array.isArray(next) ? next : []);
      setSourceSyncState("ready");
    } catch {
      setSourceSyncState("error");
    }
  }, [api]);

  const loadCalculationInputs = useCallback(async () => {
    try {
      setAvailableEdrs(await api.getAllEdrs());
    } catch {
      setCreateStatus("Could not load EDRs");
    }
  }, [api]);

  async function submitCalculation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const chosenIds = values.getAll("record_id");
    const records = availableEdrs.filter((record) => chosenIds.includes(String(record["record_id"])));
    if (records.length === 0) {
      setCreateStatus("Select one or more EDRs");
      return;
    }
    try {
      await api.runCalculation({
        records,
        calculation_id: values.get("calculation_id"),
        created_at: values.get("created_at"),
        methodology_id: values.get("methodology_id"),
        assumption_ids: String(values.get("assumption_ids") ?? "").split(/\r?\n/).filter(Boolean),
        supersedes_record_id: values.get("supersedes_record_id") || null,
        superseded_at: values.get("superseded_at") || null,
      });
      setCreateStatus("Calculation created");
      form.reset();
      await refreshRecords();
      window.dispatchEvent(new CustomEvent("calculation-created"));
    } catch {
      setCreateStatus("Calculation request failed");
    }
  }

  useEffect(() => {
    void refreshRecords();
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
    setSelectedCalcSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  }, [listQuery, listMethodologyFilter, listChunkSize]);

  const entries = useMemo(() => buildCalculationEntries(records), [records]);

  const methodologyFilterOptions = useMemo(() => {
    const next = new Set<string>();
    entries.forEach((entry) => {
      if (entry.methodologyId) {
        next.add(entry.methodologyId);
      }
    });
    return Array.from(next);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (listMethodologyFilter !== "all" && entry.methodologyId !== listMethodologyFilter) {
        return false;
      }
      return includesQuery(
        [
          entry.calculationId,
          entry.methodologyId,
          entry.createdAt,
          entry.record["supersedes_record_id"],
          entry.record["supersedes_at"],
          entry.record["superseded_at"],
          ...entry.edrReferences,
        ],
        listQuery,
      );
    });
  }, [entries, listMethodologyFilter, listQuery]);

  const listChunk = useMemo(
    () => resolveChunk(filteredEntries, listChunkSize, listPage),
    [filteredEntries, listChunkSize, listPage],
  );

  useEffect(() => {
    if (listChunk.safePage !== listPage) {
      setListPage(listChunk.safePage);
      setSelectedCalcSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.safePage, listPage]);

  useEffect(() => {
    if (!selectedCalcSelectionKey) {
      return;
    }
    const hasSelection = entries.some((entry) => entry.selectionKey === selectedCalcSelectionKey);
    if (!hasSelection) {
      setSelectedCalcSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [entries, selectedCalcSelectionKey]);

  useEffect(() => {
    if (!selectedCalcSelectionKey) {
      return;
    }
    const hasVisibleSelection = listChunk.pageRows.some((entry) => entry.selectionKey === selectedCalcSelectionKey);
    if (!hasVisibleSelection) {
      setSelectedCalcSelectionKey(null);
      setDetailRawExpanded(false);
      setMobileScreenMode("list");
    }
  }, [listChunk.pageRows, selectedCalcSelectionKey]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedCalcSelectionKey]);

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
    if (!isSplitView && mobileScreenMode === "detail" && !selectedCalcSelectionKey) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedCalcSelectionKey]);

  const selectedEntry = selectedCalcSelectionKey
    ? entries.find((entry) => entry.selectionKey === selectedCalcSelectionKey) ?? null
    : null;

  const handleSelectEntry = (selectionKey: string): void => {
    setSelectedCalcSelectionKey(selectionKey);
    setDetailRawExpanded(false);
    if (!isSplitView) {
      setMobileScreenMode("detail");
    }
  };

  const handleCloseDetail = (): void => {
    setSelectedCalcSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleChunkSizeChange = (nextSize: ChunkSize): void => {
    if (listChunkSize === nextSize) {
      return;
    }
    setListChunkSize(nextSize);
    setListPage(0);
    setSelectedCalcSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handlePrevPage = (): void => {
    setListPage((prev) => Math.max(0, prev - 1));
    setSelectedCalcSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const handleNextPage = (): void => {
    setListPage((prev) => Math.min(listChunk.pageCount - 1, prev + 1));
    setSelectedCalcSelectionKey(null);
    setDetailRawExpanded(false);
    setMobileScreenMode("list");
  };

  const summaryRows = listChunk.pageRows.map((entry) => {
    const isActive = selectedCalcSelectionKey === entry.selectionKey;
    const rowBaseStyle: React.CSSProperties = isMobileViewport
      ? {
        ...SUMMARY_ROW,
        gridTemplateColumns: "1fr",
        alignItems: "start",
        minHeight: "72px",
      }
      : SUMMARY_ROW;
    const rowStyle = isActive ? { ...rowBaseStyle, ...SUMMARY_ROW_ACTIVE } : rowBaseStyle;

    const displayLabel = `${compactIdentifier(entry.calculationId || `row-${entry.sourceIndex + 1}`)} · Row ${String(entry.sourceIndex + 1).padStart(2, "0")}`;

    const summaryMetaRows = isMobileViewport
      ? [
        `Methodology ${entry.methodologyId}`,
        `Created ${entry.createdAt}`,
        `EDR refs ${entry.edrReferences.length}`,
      ]
      : [
        `methodology_id ${entry.methodologyId}`,
        `created_at ${entry.createdAt}`,
        `EDR refs ${entry.edrReferences.length}`,
        "SOURCE: CALCULATION ENGINE",
      ];

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: rowStyle,
        className: "calc-summary-row",
        "data-calc-selection-key": entry.selectionKey,
      },
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: spacing[1], minWidth: 0 } },
        React.createElement("div", { style: SUMMARY_TITLE }, displayLabel),
        React.createElement("div", { style: { ...SUMMARY_META_ITEM, color: colors.ink } }, `RAW calculation_id ${entry.calculationId}`),
        React.createElement(
          "div",
          { style: isMobileViewport ? SUMMARY_META_MOBILE : SUMMARY_META, className: "calc-summary-meta" },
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
          "aria-label": `open-calc-detail-${entry.selectionKey}`,
          "data-calc-trigger-key": entry.selectionKey,
        },
        "Inspect",
      ),
    );
  });

  const detailCoreRows = selectedEntry
    ? [
      { label: "calculation_id", value: selectedEntry.calculationId },
      { label: "methodology_id", value: selectedEntry.methodologyId },
      { label: "created_at", value: selectedEntry.createdAt },
      { label: "edr_reference_count", value: String(selectedEntry.edrReferences.length) },
      { label: "supersedes_record_id", value: toStringValue(selectedEntry.record, "supersedes_record_id") },
      { label: "supersedes_at", value: toStringValue(selectedEntry.record, "supersedes_at") || toStringValue(selectedEntry.record, "superseded_at") },
    ].filter((row) => row.label === "supersedes_record_id" || row.label === "supersedes_at" ? row.value !== "" : true)
    : [];

  const detailCoreRowsForNarrowMobile = selectedEntry
    ? [
      ...detailCoreRows.slice(0, 4),
      ...detailCoreRows.slice(4),
    ]
    : [];

  const isNarrowMobileDetailLayout = isNarrowMobileViewport && !isSplitView;

  const detailCoreGrid = selectedEntry
    ? React.createElement(
      "div",
      {
        style: isNarrowMobileDetailLayout ? DETAIL_GRID_NARROW : DETAIL_GRID,
        className: isNarrowMobileDetailLayout ? "calc-detail-grid calc-detail-grid-mobile-single-column" : "calc-detail-grid",
      },
      ...(isNarrowMobileDetailLayout
        ? [
          React.createElement(
            "div",
            { key: "detail-group-primary", style: DETAIL_GROUP_PRIMARY },
            ...detailCoreRowsForNarrowMobile.slice(0, 4).map((field) => React.createElement(
              "div",
              { key: field.label, style: DETAIL_ROW_NARROW },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(field.label)),
              React.createElement("div", { style: VALUE_COMPACT }, field.value),
            )),
          ),
          React.createElement(
            "div",
            { key: "detail-group-secondary", style: DETAIL_GROUP_SECONDARY },
            ...detailCoreRowsForNarrowMobile.slice(4).map((field) => React.createElement(
              "div",
              { key: field.label, style: DETAIL_ROW_NARROW },
              React.createElement("div", { style: LABEL_COMPACT }, formatDisplayLabel(field.label)),
              React.createElement("div", { style: VALUE_COMPACT }, field.value),
            )),
          ),
        ]
        : detailCoreRows.map((field) => React.createElement(
          "div",
          { key: field.label, style: DETAIL_ROW },
          React.createElement("div", { style: LABEL }, formatDisplayLabel(field.label)),
          React.createElement("div", { style: VALUE }, field.value),
        ))),
    )
    : null;

  const selectedInputValues = selectedEntry ? getObjectEntries(selectedEntry.record["input_values"]) : [];
  const selectedOutputValues = selectedEntry ? formatNumericOutputs(selectedEntry.record) : [];
  const selectedAssumptionIds = selectedEntry ? collectIdsFromUnknownArray(selectedEntry.record["assumption_ids"]) : [];
  const selectedSteps = selectedEntry && Array.isArray(selectedEntry.record["arithmetic_steps"])
    ? selectedEntry.record["arithmetic_steps"]
    : [];

  const detailSurface = selectedEntry
    ? React.createElement(
      "div",
      { id: "calc-detail-surface", style: SURFACE_FRAME },
      React.createElement(
        "div",
        { style: SURFACE_HEAD },
        React.createElement(
          "div",
          { style: { minWidth: 0, ...TOKEN_WRAP } },
          React.createElement("div", { style: SURFACE_TITLE }, `Selected ${compactIdentifier(selectedEntry.calculationId || `row-${selectedEntry.sourceIndex + 1}`)}`),
          React.createElement("div", { style: { ...VALUE, fontSize: typography.fontSize.xs, color: colors.inkMute } }, `RAW calculation_id ${selectedEntry.calculationId}`),
        ),
        React.createElement(
          "div",
          {
            style: isNarrowMobileDetailLayout
              ? { display: "flex", flexDirection: "column", alignItems: "stretch", gap: spacing[1], width: "100%" }
              : { display: "flex", alignItems: "center", gap: spacing[1], flexWrap: "wrap" },
            className: "calc-detail-actions",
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
        React.createElement("div", { style: SURFACE_TITLE }, "EDR References"),
        selectedEntry.edrReferences.length > 0
          ? React.createElement(
            "div",
            {
              style: isNarrowMobileDetailLayout
                ? NARROW_CHIP_STACK
                : { display: "flex", flexWrap: "wrap", gap: spacing[1], minWidth: 0 },
            },
            ...selectedEntry.edrReferences.map((idValue, index) => React.createElement(
              "span",
              { key: `${selectedEntry.selectionKey}/edr/${index}`, style: TAG },
              idValue,
            )),
          )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Input Values"),
        selectedInputValues.length > 0
          ? isNarrowMobileDetailLayout
            ? React.createElement(
              "div",
              { style: NARROW_STACK, className: "calc-narrow-input-values-stack" },
              ...selectedInputValues.map(([key, value]) => React.createElement(
                "div",
                { key, style: NARROW_KEY_VALUE_BLOCK },
                React.createElement("div", { style: LABEL_COMPACT }, key),
                React.createElement("div", { style: VALUE_COMPACT }, toDisplayValue(value)),
              )),
            )
            : React.createElement(
              "div",
              { style: DETAIL_GRID },
              ...selectedInputValues.map(([key, value]) => React.createElement(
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
        React.createElement("div", { style: SURFACE_TITLE }, "Arithmetic Steps"),
        selectedSteps.length > 0
          ? React.createElement(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
            ...selectedSteps.map((step, index) => {
              const stepRecord = step && typeof step === "object" ? step as Record<string, unknown> : {};
              const stepInputs = getObjectEntries(stepRecord["inputs"]);
              return React.createElement(
                "div",
                {
                  key: `${selectedEntry.selectionKey}/step/${index}`,
                  style: isNarrowMobileDetailLayout ? STEP_CARD_NARROW : STEP_CARD,
                },
                React.createElement("div", { style: isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE }, `step ${String(stepRecord["step"] ?? index + 1)}`),
                React.createElement("div", { style: { ...(isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE), color: colors.inkSoft } }, `expression ${toDisplayValue(stepRecord["expression"])}`),
                stepInputs.length > 0 && React.createElement(
                  "div",
                  {
                    style: isNarrowMobileDetailLayout
                      ? { display: "grid", gridTemplateColumns: "1fr", gap: spacing[2], minWidth: 0 }
                      : { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: spacing[1], minWidth: 0 },
                    className: isNarrowMobileDetailLayout ? "calc-narrow-step-inputs" : undefined,
                  },
                  ...stepInputs.map(([inputKey, inputValue]) => React.createElement(
                    "div",
                    {
                      key: `${selectedEntry.selectionKey}/step/${index}/input/${inputKey}`,
                      style: isNarrowMobileDetailLayout ? NARROW_KEY_VALUE_BLOCK : DETAIL_ROW,
                    },
                    React.createElement("div", { style: isNarrowMobileDetailLayout ? LABEL_COMPACT : LABEL }, inputKey),
                    React.createElement("div", { style: isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE }, toDisplayValue(inputValue)),
                  )),
                ),
                React.createElement("div", { style: { ...(isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE), color: colors.ink } }, `result ${toDisplayValue(stepRecord["result"])}`),
              );
            }),
          )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      React.createElement(
        "div",
        { style: isNarrowMobileDetailLayout ? DETAIL_SECTION_NARROW : DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Output Values"),
        selectedOutputValues.length > 0
          ? React.createElement("div", {
            style: isNarrowMobileDetailLayout
              ? { ...OUTPUT_GRID, gridTemplateColumns: "1fr" }
              : OUTPUT_GRID,
            className: "crv-numeric-grid",
          },
            ...selectedOutputValues.map((out, j) => {
              const parsed = parseNumericOutputKey(out.key);
              return React.createElement(
                "div",
                {
                  key: j,
                  style: isNarrowMobileDetailLayout ? { ...OUTPUT_BLOCK, gap: spacing[3], padding: spacing[3] } : OUTPUT_BLOCK,
                  className: "crv-output-block",
                },
                React.createElement(
                  "div",
                  { style: OUTPUT_STACK },
                  React.createElement("div", { style: isNarrowMobileDetailLayout ? LABEL_COMPACT : LABEL }, "Record"),
                  React.createElement("div", { style: isNarrowMobileDetailLayout ? VALUE_COMPACT : ID_VALUE }, parsed.recordId),
                ),
                React.createElement(
                  "div",
                  { style: OUTPUT_STACK },
                  React.createElement("div", { style: isNarrowMobileDetailLayout ? LABEL_COMPACT : LABEL }, formatDisplayLabel(parsed.resultLabel)),
                  React.createElement("div", { style: isNarrowMobileDetailLayout ? VALUE_COMPACT : VALUE }, out.value),
                ),
              );
            }),
          )
          : React.createElement("div", { style: PAGE_TEXT }, "none"),
      ),
      selectedAssumptionIds.length > 0 && React.createElement(
        "div",
        { style: DETAIL_SECTION },
        React.createElement("div", { style: SURFACE_TITLE }, "Assumption IDs"),
        React.createElement(
          "div",
          { style: { display: "flex", flexWrap: "wrap", gap: spacing[1], minWidth: 0 } },
          ...selectedAssumptionIds.map((idValue, index) => React.createElement(
            "span",
            { key: `${selectedEntry.selectionKey}/assumption/${index}`, style: TAG },
            idValue,
          )),
        ),
      ),
      onNavigateToDeclaration && React.createElement(
        "div",
        { style: { display: "flex", justifyContent: "flex-start", minWidth: 0 } },
        React.createElement(
          "button",
          {
            type: "button",
            style: isNarrowMobileDetailLayout ? { ...BTN, width: "100%", minHeight: "38px" } : BTN,
            onClick: () => onNavigateToDeclaration(selectedEntry.calculationId),
          },
          "Generate Declaration",
        ),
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
      detailRawExpanded && React.createElement("pre", { style: PRE, "data-calc-raw-payload": "true" }, JSON.stringify(selectedEntry.record, null, 2)),
    )
    : React.createElement(
      "div",
      { id: "calc-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_TITLE }, "Calculation Detail"),
      React.createElement("div", { style: EMPTY_TEXT }, "Select a calculation run to view details"),
    );

  const createCalculation = React.createElement("details", {
    style: { padding: spacing[2], minWidth: 0 },
    onToggle: (event: React.SyntheticEvent<HTMLDetailsElement>) => {
      if (event.currentTarget.open) void loadCalculationInputs();
    },
  },
    React.createElement("summary", null, "Run calculation"),
    React.createElement("form", { onSubmit: submitCalculation, style: { display: "grid", gap: spacing[2], marginTop: spacing[2], minWidth: 0 } },
      React.createElement("label", null,
        React.createElement("span", { style: LABEL }, "Source EDRs"),
        React.createElement("select", { style: { ...SELECT, width: "100%" }, name: "record_id", multiple: true, required: true },
          ...availableEdrs.map((record) => {
            const id = String(record["record_id"]);
            return React.createElement("option", { value: id, key: id }, id);
          }),
        ),
      ),
      ...[
        { name: "calculation_id", label: "Calculation ID", required: true },
        { name: "created_at", label: "Calculation timestamp (UTC)", required: true },
        { name: "methodology_id", label: "Methodology ID", required: true },
        { name: "supersedes_record_id", label: "Predecessor ID", required: false },
        { name: "superseded_at", label: "Correction timestamp (UTC)", required: false },
      ].map(({ name, label, required }) => React.createElement("label", { key: name },
        React.createElement("span", { style: LABEL }, label),
        React.createElement("input", { style: INPUT, name, required }),
      )),
      React.createElement("label", null,
        React.createElement("span", { style: LABEL }, "Assumption IDs (one per line)"),
        React.createElement("textarea", { style: INPUT, name: "assumption_ids", rows: 2 }),
      ),
      React.createElement("button", { style: BTN, type: "submit" }, "Run calculation"),
      React.createElement("div", { role: "status" }, createStatus),
    ),
  );

  const listSurface = React.createElement(
    "div",
    { id: "calc-master-surface", style: SURFACE_FRAME },
    React.createElement(
      "div",
      {
        style: isMobileViewport
          ? { ...SURFACE_HEAD, flexDirection: "column", alignItems: "flex-start", gap: spacing[1] }
          : SURFACE_HEAD,
      },
      React.createElement("div", { style: SURFACE_TITLE }, "Calculation Master List"),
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
        className: "calc-filter-bar",
      },
      React.createElement(
        "label",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "LOCAL CALC SEARCH"),
        React.createElement("input", {
          value: listQuery,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          placeholder: "search by calculation/methodology/created_at/edr",
          style: INPUT,
          "aria-label": "local-calc-search",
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
            "aria-label": "local-calc-methodology-filter",
          },
          React.createElement("option", { value: "all" }, "all"),
          ...methodologyFilterOptions.map((option) => React.createElement("option", { key: option, value: option }, option)),
        ),
      ),
      React.createElement(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 } },
        React.createElement("span", { style: LABEL }, "CHUNK SIZE"),
        renderChunkControls("calc-list", listChunkSize, isMobileViewport, handleChunkSizeChange),
      ),
    ),
    createCalculation,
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
            "aria-label": "calc-page-prev",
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
            "aria-label": "calc-page-next",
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
      { style: SCREEN_HEAD, className: "calc-screen-head" },
      React.createElement(
        "div",
        null,
        React.createElement(
          "div",
          { style: EYEBROW },
          React.createElement("span", { style: EYEBROW_NUM }, "02"),
          "Runs",
        ),
        React.createElement("h1", { style: SCREEN_TITLE }, "CALCULATION RUNS"),
      ),
      React.createElement(
        "div",
        { style: META },
        React.createElement(
          "div",
          { className: "calc-meta-signals" },
          React.createElement("div", { style: SIGNAL }, "OUTPUT"),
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
        title: "Calculation Navigation",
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
