import React, { useState, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useApi } from "../hooks/useApi.js";
import { Card, EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const CardAny = Card as unknown as React.ComponentType<any>;
const SectionAny = Section as unknown as React.ComponentType<any>;
const FieldAny = Field as unknown as React.ComponentType<any>;

type GovernanceRecordKind = "decision_log" | "authorization" | "override";
type GovernanceFilter = "all" | GovernanceRecordKind;
type MobileScreenMode = "list" | "detail";

type ListStateSnapshot = {
  readonly listQuery: string;
  readonly listCategoryFilter: GovernanceFilter;
  readonly listChunkSize: number;
  readonly listPage: number;
  readonly listScrollTop: number;
  readonly lastSelectedRecordSelectionKey: string | null;
};

type GovernanceEntry = {
  readonly kind: GovernanceRecordKind;
  readonly record: Record<string, unknown>;
  readonly sourceIndex: number;
  readonly globalIndex: number;
  readonly identity: string;
  readonly rawId: string;
  readonly timestamp: string;
  readonly traceSource: string;
  readonly selectionKey: string;
};

const SectionOrderByKind: Record<GovernanceRecordKind, readonly string[]> = {
  decision_log: [
    "log_id",
    "actor_role",
    "action_type",
    "action_description",
    "justification_text",
    "entity_reference_type",
    "entity_reference_id",
    "timestamp",
  ],
  authorization: [
    "authorization_id",
    "actor_role",
    "action_type",
    "target_entity_type",
    "target_entity_id",
    "timestamp",
  ],
  override: [
    "override_id",
    "actor_role",
    "justification_text",
    "target_entity_type",
    "target_entity_id",
    "timestamp",
  ],
};

const CHUNK_OPTIONS = [10, 25, 50] as const;
const GOVERNANCE_LIST_ROUTE = "#governance/list";
const GOVERNANCE_DETAIL_ROUTE_PREFIX = "#governance/detail/";
const TABLET_SPLIT_MIN_WIDTH = 880;
const SOURCE_REFRESH_RETRY_DELAY_MS = 180;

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
  color: colors.inkMute,
  fontWeight: typography.fontWeight.medium,
  lineHeight: 1.35,
  whiteSpace: "normal" as const,
  overflowWrap: "normal",
  wordBreak: "normal",
};

const GRID_3: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: spacing[2],
  marginBottom: spacing[2],
};

const GRID_FULL: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: spacing[2],
  marginBottom: spacing[2],
};

const FIELD_ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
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

const TEXTAREA: React.CSSProperties = {
  minHeight: "78px",
  padding: "10px 11px",
  fontSize: typography.fontSize.sm,
  fontFamily: typography.fontFamily.mono,
  border: `1px solid ${colors.line}`,
  background: colors.paper,
  color: colors.ink,
  borderRadius: borderRadius.md,
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box" as const,
  resize: "vertical" as const,
  appearance: "none",
  WebkitAppearance: "none",
  outline: "none",
};

const BTN_PRIMARY: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  padding: "9px 16px",
  fontFamily: typography.fontFamily.sans,
  fontSize: "13px",
  fontWeight: 500,
  color: colors.paper,
  background: colors.ink,
  border: "none",
  borderRadius: borderRadius.md,
  cursor: "pointer",
  transition: "background 0.12s",
  marginTop: spacing[2],
  minWidth: 0,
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
  marginTop: spacing[2],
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
  marginTop: 0,
  padding: "5px 10px",
  minHeight: "34px",
};

const CONTAINER: React.CSSProperties = {
  maxWidth: "100%",
  width: "100%",
  minWidth: 0,
};

const SCREEN_HEAD: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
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
  fontSize: "26px",
  lineHeight: "1.12",
  fontWeight: 600,
  letterSpacing: typography.letterSpacing.tight,
  margin: 0,
  color: colors.ink,
  fontFamily: typography.fontFamily.sans,
};

const META: React.CSSProperties = {
  textAlign: "right" as const,
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.inkMute,
  lineHeight: 1.5,
  minWidth: 0,
  ...TOKEN_WRAP,
};

const CARD_WRAPPER: React.CSSProperties = {
  padding: 0,
};

const FILTER_BAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.55fr) minmax(190px, 1fr) minmax(170px, 1fr)",
  gap: spacing[2],
  marginBottom: spacing[3],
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
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap" as const,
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
  color: colors.ink,
  lineHeight: 1.45,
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

const MASTER_DETAIL_SPLIT: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(360px, 43%) minmax(0, 1fr)",
  gap: spacing[4],
  alignItems: "stretch",
  minWidth: 0,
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

const PAGE_TEXT: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
  ...TOKEN_WRAP,
  minWidth: 0,
};

const DETAIL_TABLE: React.CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};

const DETAIL_TH: React.CSSProperties = {
  ...LABEL,
  textAlign: "left",
  padding: `${spacing[2]} ${spacing[2]}`,
  borderBottom: `1px solid ${colors.line}`,
  width: "33%",
};

const DETAIL_TD: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  lineHeight: 1.45,
  color: colors.ink,
  padding: `${spacing[2]} ${spacing[2]}`,
  borderBottom: `1px solid ${colors.line}`,
  ...TOKEN_WRAP,
};

const TRACE_CARD_STACK: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const TRACE_CARD: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  background: colors.paper,
  borderRadius: borderRadius.sm,
  padding: spacing[3],
  display: "flex",
  flexDirection: "column",
  gap: spacing[2],
  minWidth: 0,
};

const TRACE_CARD_FIELD: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
};

const TRACE_CARD_VALUE: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  color: colors.ink,
  lineHeight: 1.45,
  minWidth: 0,
  ...TOKEN_WRAP_NARROW,
};

const PRE: React.CSSProperties = {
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

const RESPONSIVE_CSS = `
.gov-screen-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 20px;
  align-items: start;
}

.gov-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.gov-card-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
  padding: 0;
}

.gov-action-button {
  min-height: 38px;
}
.gov-summary-row button {
  min-height: 34px;
}
.gov-summary-row {
  min-height: 66px;
}
.gov-filter-grid > div {
  min-width: 0;
}
.gov-filter-grid .gov-filter-label {
  white-space: normal;
  overflow-wrap: break-word;
  word-break: break-word;
}

@media (max-width: 1023px) {
  .gov-filter-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
  }
  .gov-filter-grid > :last-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 767px) {
  .gov-screen-head {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .gov-screen-head .gov-meta {
    text-align: left;
  }
  .gov-screen-head .gov-title {
    font-size: 20px;
  }
  .gov-card-wrap {
    gap: 10px;
    padding: 0;
  }
  .gov-form-grid {
    grid-template-columns: 1fr !important;
    gap: 10px;
  }
  .gov-input,
  .gov-textarea {
    width: 100% !important;
    min-width: 0 !important;
  }
  .gov-textarea {
    min-height: 108px;
  }
  .gov-action-button {
    display: inline-flex;
    width: 100%;
    justify-content: center;
    min-height: 42px;
  }
  .gov-summary-row {
    grid-template-columns: 1fr;
    min-height: 72px;
  }
  .gov-summary-row button {
    width: 100%;
    min-height: 38px;
  }
}
`;

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function Field(props: { label: string; children: React.ReactNode; labelClassName?: string }) {
  return React.createElement(
    "div",
    { style: FIELD_ROW, className: "gov-field-row" },
    React.createElement("div", { style: LABEL, className: props.labelClassName }, props.label),
    props.children,
  );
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

function parseGovernanceRoute(hashValue: string): {
  readonly screen: MobileScreenMode;
  readonly selectedRecordIdentity: string | null;
} {
  if (hashValue.startsWith(GOVERNANCE_DETAIL_ROUTE_PREFIX)) {
    const rawIdentity = hashValue.slice(GOVERNANCE_DETAIL_ROUTE_PREFIX.length);
    const recordIdentity = decodeURIComponent(rawIdentity);
    if (recordIdentity) {
      return { screen: "detail", selectedRecordIdentity: recordIdentity };
    }
  }
  return { screen: "list", selectedRecordIdentity: null };
}

function buildGovernanceDetailRoute(recordIdentity: string): string {
  return `${GOVERNANCE_DETAIL_ROUTE_PREFIX}${encodeURIComponent(recordIdentity)}`;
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
  readonly timestamp?: string;
  readonly traceSource?: string;
  readonly entryPrefix?: string;
}): string {
  const compactId = compactIdentifier(input.id);
  const createdLabel = extractDateLabel(input.timestamp ?? "");
  const traceLabel = extractTraceLabel(input.traceSource ?? "");
  const entryPrefix = input.entryPrefix ?? "Row";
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

function buildRecordIdentity(kind: GovernanceRecordKind, record: Record<string, unknown>): string {
  if (kind === "decision_log") {
    return String(record["log_id"] ?? "");
  }
  if (kind === "authorization") {
    return String(record["authorization_id"] ?? "");
  }
  return String(record["override_id"] ?? "");
}

function extractTraceSource(kind: GovernanceRecordKind, record: Record<string, unknown>): string {
  if (kind === "decision_log") {
    return `${String(record["entity_reference_type"] ?? "")}:${String(record["entity_reference_id"] ?? "")}`;
  }
  return `${String(record["target_entity_type"] ?? "")}:${String(record["target_entity_id"] ?? "")}`;
}

function buildRecordSelectionKey(
  kind: GovernanceRecordKind,
  recordIdentity: string,
  timestamp: string,
  traceSource: string,
  sourceIndex: number,
): string {
  return `${kind}::${recordIdentity}::${timestamp}::${traceSource}::${sourceIndex}`;
}

function buildGovernanceEntries(
  decisions: readonly Record<string, unknown>[],
  auths: readonly Record<string, unknown>[],
  overrides: readonly Record<string, unknown>[],
): readonly GovernanceEntry[] {
  const entries: GovernanceEntry[] = [];

  decisions.forEach((record, sourceIndex) => {
    const identity = buildRecordIdentity("decision_log", record);
    const timestamp = String(record["timestamp"] ?? "");
    const traceSource = extractTraceSource("decision_log", record);
    entries.push({
      kind: "decision_log",
      record,
      sourceIndex,
      globalIndex: entries.length,
      identity,
      rawId: identity,
      timestamp,
      traceSource,
      selectionKey: buildRecordSelectionKey("decision_log", identity, timestamp, traceSource, sourceIndex),
    });
  });

  auths.forEach((record, sourceIndex) => {
    const identity = buildRecordIdentity("authorization", record);
    const timestamp = String(record["timestamp"] ?? "");
    const traceSource = extractTraceSource("authorization", record);
    entries.push({
      kind: "authorization",
      record,
      sourceIndex,
      globalIndex: entries.length,
      identity,
      rawId: identity,
      timestamp,
      traceSource,
      selectionKey: buildRecordSelectionKey("authorization", identity, timestamp, traceSource, sourceIndex),
    });
  });

  overrides.forEach((record, sourceIndex) => {
    const identity = buildRecordIdentity("override", record);
    const timestamp = String(record["timestamp"] ?? "");
    const traceSource = extractTraceSource("override", record);
    entries.push({
      kind: "override",
      record,
      sourceIndex,
      globalIndex: entries.length,
      identity,
      rawId: identity,
      timestamp,
      traceSource,
      selectionKey: buildRecordSelectionKey("override", identity, timestamp, traceSource, sourceIndex),
    });
  });

  return entries;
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

export async function runGovernanceWriteWithRefresh(
  writeOperation: () => Promise<unknown>,
  refreshOperation: () => Promise<void>,
  setStatus: (status: string | null) => void,
  successStatus: string,
): Promise<void> {
  setStatus(null);
  try {
    await writeOperation();
  } catch {
    setStatus("REQUEST FAILED");
    return;
  }

  await refreshOperation().catch(() => {});
  setStatus(successStatus);
}

export function GovernanceRecorder(): React.ReactElement {
  const api = useApi();
  const [status, setStatus] = useState<string | null>(null);

  const [dlLogId, setDlLogId] = useState("");
  const [dlActor, setDlActor] = useState("");
  const [dlAction, setDlAction] = useState("");
  const [dlDescription, setDlDescription] = useState("");
  const [dlJustification, setDlJustification] = useState("");
  const [dlEntityRefId, setDlEntityRefId] = useState("");
  const [dlEntityRefType, setDlEntityRefType] = useState("");
  const [dlTimestamp, setDlTimestamp] = useState("");

  const [authId, setAuthId] = useState("");
  const [authActor, setAuthActor] = useState("");
  const [authAction, setAuthAction] = useState("");
  const [authTargetId, setAuthTargetId] = useState("");
  const [authTargetType, setAuthTargetType] = useState("");
  const [authTimestamp, setAuthTimestamp] = useState("");

  const [ovrId, setOvrId] = useState("");
  const [ovrActor, setOvrActor] = useState("");
  const [ovrJustification, setOvrJustification] = useState("");
  const [ovrTargetId, setOvrTargetId] = useState("");
  const [ovrTargetType, setOvrTargetType] = useState("");
  const [ovrTimestamp, setOvrTimestamp] = useState("");

  const [decisions, setDecisions] = useState<readonly Record<string, unknown>[]>([]);
  const [auths, setAuths] = useState<readonly Record<string, unknown>[]>([]);
  const [overrides, setOverrides] = useState<readonly Record<string, unknown>[]>([]);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [listQuery, setListQuery] = useState("");
  const [listCategoryFilter, setListCategoryFilter] = useState<GovernanceFilter>("all");
  const [listChunkSize, setListChunkSize] = useState<number>(25);
  const [listPage, setListPage] = useState(0);

  const [selectedRecordIdentity, setSelectedRecordIdentity] = useState<string | null>(null);
  const [selectedRecordSelectionKey, setSelectedRecordSelectionKey] = useState<string | null>(null);
  const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>("list");
  const [detailRawExpanded, setDetailRawExpanded] = useState(false);
  const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({
    listQuery: "",
    listCategoryFilter: "all",
    listChunkSize: 25,
    listPage: 0,
    listScrollTop: 0,
    lastSelectedRecordSelectionKey: null,
  });
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return 1024;
    }
    return window.innerWidth;
  });

  const listSurfaceRef = useRef<HTMLDivElement | null>(null);
  const pendingListRestoreRef = useRef(false);

  const refreshGovernanceCollections = useCallback(async () => {
    setSourceSyncState((prev) => (prev === "ready" ? prev : "loading"));

    const loadCollections = async (): Promise<void> => {
      const [nextDecisions, nextAuths, nextOverrides] = await Promise.all([
        api.getAllDecisions(),
        api.getAllAuthorizations(),
        api.getAllOverrides(),
      ]);
      setDecisions(Array.isArray(nextDecisions) ? nextDecisions : []);
      setAuths(Array.isArray(nextAuths) ? nextAuths : []);
      setOverrides(Array.isArray(nextOverrides) ? nextOverrides : []);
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

  const refreshDecisions = useCallback(async () => {
    await refreshGovernanceCollections();
  }, [refreshGovernanceCollections]);

  const refreshAuths = useCallback(async () => {
    await refreshGovernanceCollections();
  }, [refreshGovernanceCollections]);

  const refreshOverrides = useCallback(async () => {
    await refreshGovernanceCollections();
  }, [refreshGovernanceCollections]);

  useEffect(() => {
    void refreshGovernanceCollections();
  }, [refreshGovernanceCollections]);

  useEffect(() => {
    const onRuntimeStateUpdated = () => { void refreshGovernanceCollections(); };
    window.addEventListener("demo-runtime-state-updated", onRuntimeStateUpdated);
    return () => {
      window.removeEventListener("demo-runtime-state-updated", onRuntimeStateUpdated);
    };
  }, [refreshGovernanceCollections]);

  useEffect(() => {
    setListPage(0);
  }, [listQuery, listCategoryFilter, listChunkSize]);

  const isMobileViewport = viewportWidth <= 767;
  const isTabletViewport = viewportWidth >= 768 && viewportWidth <= 1023;
  const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH);
  const useMobileDetailTraceCards = isMobileViewport && !isSplitView;

  const setGovernanceRouteHash = useCallback((nextHash: string) => {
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
      const parsed = parseGovernanceRoute(window.location.hash || "");
      setMobileScreenMode(parsed.screen);
      setSelectedRecordIdentity(parsed.selectedRecordIdentity);
    };
    applyRoute();
    window.addEventListener("hashchange", applyRoute);
    return () => {
      window.removeEventListener("hashchange", applyRoute);
    };
  }, []);

  const safeDecisions = Array.isArray(decisions) ? decisions : [];
  const safeAuths = Array.isArray(auths) ? auths : [];
  const safeOverrides = Array.isArray(overrides) ? overrides : [];

  const governanceEntries = buildGovernanceEntries(safeDecisions, safeAuths, safeOverrides);
  const totalRecords = governanceEntries.length;

  const duplicateIdentityCounts = governanceEntries.reduce<Record<string, number>>((acc, entry) => {
    const nextCount = (acc[entry.identity] ?? 0) + 1;
    return {
      ...acc,
      [entry.identity]: nextCount,
    };
  }, {});

  const filteredEntries = governanceEntries.filter((entry) => {
    if (listCategoryFilter !== "all" && entry.kind !== listCategoryFilter) {
      return false;
    }
    return includesQuery([
      entry.identity,
      entry.kind,
      entry.timestamp,
      entry.traceSource,
      entry.record["actor_role"],
      entry.record["action_type"],
      entry.record["action_description"],
      entry.record["justification_text"],
      entry.record["target_entity_type"],
      entry.record["target_entity_id"],
      entry.record["entity_reference_type"],
      entry.record["entity_reference_id"],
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
      if (selectedRecordIdentity) {
        setGovernanceRouteHash(buildGovernanceDetailRoute(selectedRecordIdentity));
      } else {
        setGovernanceRouteHash(GOVERNANCE_LIST_ROUTE);
      }
      return;
    }
    if (mobileScreenMode === "detail" && selectedRecordIdentity) {
      setGovernanceRouteHash(buildGovernanceDetailRoute(selectedRecordIdentity));
    } else {
      setGovernanceRouteHash(GOVERNANCE_LIST_ROUTE);
    }
  }, [isSplitView, mobileScreenMode, selectedRecordIdentity, setGovernanceRouteHash]);

  useEffect(() => {
    if (!selectedRecordIdentity) {
      setSelectedRecordSelectionKey(null);
      return;
    }

    const matchingById = governanceEntries
      .filter((entry) => entry.identity === selectedRecordIdentity);

    if (matchingById.length === 0) {
      setSelectedRecordIdentity(null);
      setSelectedRecordSelectionKey(null);
      setMobileScreenMode("list");
      return;
    }

    if (selectedRecordSelectionKey) {
      const hasCurrentSelection = matchingById.some((entry) => entry.selectionKey === selectedRecordSelectionKey);
      if (hasCurrentSelection) {
        return;
      }
    }

    setSelectedRecordSelectionKey(matchingById[0]?.selectionKey ?? null);
  }, [governanceEntries, selectedRecordIdentity, selectedRecordSelectionKey]);

  useEffect(() => {
    if (isSplitView) {
      return;
    }
    if (mobileScreenMode === "detail" && !selectedRecordIdentity) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedRecordIdentity]);

  useEffect(() => {
    setDetailRawExpanded(false);
  }, [selectedRecordSelectionKey]);

  const restoreListSnapshot = useCallback(() => {
    setListQuery(listStateSnapshot.listQuery);
    setListCategoryFilter(listStateSnapshot.listCategoryFilter);
    setListChunkSize(listStateSnapshot.listChunkSize);
    setListPage(listStateSnapshot.listPage);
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

    const selectedTrigger = listStateSnapshot.lastSelectedRecordSelectionKey
      ? listSurfaceRef.current?.querySelector<HTMLButtonElement>(
        `[data-record-trigger-key="${listStateSnapshot.lastSelectedRecordSelectionKey}"]`,
      )
      : null;

    if (selectedTrigger) {
      selectedTrigger.focus();
      return;
    }

    listSurfaceRef.current?.focus();
  }, [isSplitView, listStateSnapshot, mobileScreenMode]);

  const handleSelectRecord = (recordIdentity: string, recordSelectionKey: string) => {
    if (!isSplitView) {
      const listScrollTop = typeof window === "undefined" ? 0 : window.scrollY;
      setListStateSnapshot({
        listQuery,
        listCategoryFilter,
        listChunkSize,
        listPage,
        listScrollTop,
        lastSelectedRecordSelectionKey: recordSelectionKey,
      });
    }

    setSelectedRecordIdentity(recordIdentity);
    setSelectedRecordSelectionKey(recordSelectionKey);

    if (isSplitView) {
      setGovernanceRouteHash(buildGovernanceDetailRoute(recordIdentity));
      return;
    }

    setMobileScreenMode("detail");
    setGovernanceRouteHash(buildGovernanceDetailRoute(recordIdentity));
  };

  const handleBackToList = () => {
    restoreListSnapshot();
    setMobileScreenMode("list");
    setGovernanceRouteHash(GOVERNANCE_LIST_ROUTE);
    pendingListRestoreRef.current = true;
  };

  const handleDecision = useCallback(async () => {
    await runGovernanceWriteWithRefresh(
      () => api.recordDecision({
        log_id: dlLogId,
        actor_role: dlActor,
        action_type: dlAction,
        action_description: dlDescription,
        justification_text: dlJustification || null,
        entity_reference_id: dlEntityRefId || null,
        entity_reference_type: dlEntityRefType || null,
        timestamp: dlTimestamp,
      }),
      refreshDecisions,
      setStatus,
      "DECISION STORED",
    );
  }, [api, dlLogId, dlActor, dlAction, dlDescription, dlJustification, dlEntityRefId, dlEntityRefType, dlTimestamp, refreshDecisions]);

  const handleAuth = useCallback(async () => {
    await runGovernanceWriteWithRefresh(
      () => api.recordAuthorization({
        authorization_id: authId,
        actor_role: authActor,
        action_type: authAction,
        target_entity_id: authTargetId,
        target_entity_type: authTargetType,
        timestamp: authTimestamp,
      }),
      refreshAuths,
      setStatus,
      "AUTHORIZATION STORED",
    );
  }, [api, authId, authActor, authAction, authTargetId, authTargetType, authTimestamp, refreshAuths]);

  const handleOverride = useCallback(async () => {
    await runGovernanceWriteWithRefresh(
      () => api.recordOverride({
        override_id: ovrId,
        actor_role: ovrActor,
        justification_text: ovrJustification,
        target_entity_id: ovrTargetId,
        target_entity_type: ovrTargetType,
        timestamp: ovrTimestamp,
      }),
      refreshOverrides,
      setStatus,
      "OVERRIDE STORED",
    );
  }, [api, ovrId, ovrActor, ovrJustification, ovrTargetId, ovrTargetType, ovrTimestamp, refreshOverrides]);

  const selectedRecordByKey = selectedRecordSelectionKey
    ? governanceEntries.find((entry) => entry.selectionKey === selectedRecordSelectionKey) ?? null
    : null;
  const selectedRecord = selectedRecordByKey
    ?? (selectedRecordIdentity
      ? governanceEntries.find((entry) => entry.identity === selectedRecordIdentity) ?? null
      : null);

  const selectedRecordDisplayLabel = selectedRecord
    ? buildDeterministicDisplayLabel({
      id: selectedRecord.identity,
      sourceIndex: selectedRecord.sourceIndex,
      timestamp: selectedRecord.timestamp,
      traceSource: selectedRecord.traceSource,
      entryPrefix: "Entry",
    })
    : "";

  const sourceSyncStatusEl = sourceSyncState === "error"
    ? React.createElement("div", { style: { ...STATUS_LINE, marginTop: 0, marginBottom: spacing[2] } },
      "Unable to refresh governance sources. Retry by navigating tabs or using Reset Demo.",
    )
    : null;

  const selectedFieldOrder = selectedRecord ? SectionOrderByKind[selectedRecord.kind] : [];

  const headerEl = React.createElement("header", { style: SCREEN_HEAD, className: "gov-screen-head" },
    React.createElement("div", null,
      React.createElement("div", { style: EYEBROW },
        React.createElement("span", { style: EYEBROW_NUM }, "06"),
        "Governance",
      ),
      React.createElement("h1", { style: SCREEN_TITLE, className: "gov-title" }, "GOVERNANCE RECORDER"),
    ),
    React.createElement("div", { style: META, className: "gov-meta" },
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Records: "),
        React.createElement("span", { style: { color: colors.ink } }, totalRecords),
      ),
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Route: "),
        React.createElement(
          "span",
          { style: { color: colors.ink } },
          selectedRecordIdentity ? buildGovernanceDetailRoute(selectedRecordIdentity) : GOVERNANCE_LIST_ROUTE,
        ),
      ),
    ),
  );

  const summaryRows = listChunk.pageRows.map((entry) => {
    const hasDuplicateIdentity = (duplicateIdentityCounts[entry.identity] ?? 0) > 1;
    const displayLabel = buildDeterministicDisplayLabel({
      id: entry.identity,
      sourceIndex: entry.sourceIndex,
      timestamp: entry.timestamp,
      traceSource: entry.traceSource,
      entryPrefix: "Row",
    });
    const isActive = selectedRecordSelectionKey === entry.selectionKey;

    return React.createElement(
      "div",
      {
        key: entry.selectionKey,
        style: isActive ? { ...SUMMARY_ROW, ...SUMMARY_ROW_ACTIVE } : SUMMARY_ROW,
        className: "gov-summary-row",
        "data-record-identity": entry.identity,
      },
      React.createElement("div", null,
        React.createElement("div", { style: SUMMARY_TITLE }, hasDuplicateIdentity ? displayLabel : `${compactIdentifier(entry.identity)} · ${extractDateLabel(entry.timestamp) || "NO-DATE"}`),
        React.createElement("div", { style: SUMMARY_META }, `RAW ID ${entry.rawId}`),
        React.createElement("div", { style: SUMMARY_META }, `CATEGORY ${entry.kind}`),
        React.createElement("div", { style: SUMMARY_META }, `TRACE ${entry.traceSource || "-"}`),
        React.createElement("div", { style: SUMMARY_META }, `TIMESTAMP ${entry.timestamp || "-"}`),
      ),
      React.createElement(
        "button",
        {
          type: "button",
          style: SMALL_BTN,
          onClick: () => handleSelectRecord(entry.identity, entry.selectionKey),
          "aria-label": `open-detail-${entry.selectionKey}`,
          "data-record-trigger-key": entry.selectionKey,
        },
        "Open",
      ),
    );
  });

  const listSurface = React.createElement(
    "div",
    {
      id: "governance-list-surface",
      style: SURFACE_FRAME,
      ref: listSurfaceRef,
      tabIndex: -1,
    },
    React.createElement("div", { style: SURFACE_HEAD },
      React.createElement("div", { style: LABEL }, "GOVERNANCE SUMMARY ROWS"),
      React.createElement("div", { style: PAGE_TEXT }, `${filteredEntries.length} visible`),
    ),
    React.createElement("div", { style: SURFACE_BODY },
      React.createElement("div", { style: FILTER_BAR, className: "gov-filter-grid" },
        React.createElement(FieldAny, {
          label: "LOCAL GOVERNANCE SEARCH",
          labelClassName: "gov-filter-label",
          children: React.createElement("input", {
            className: "gov-input",
            style: INPUT,
            value: listQuery,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setListQuery(e.target.value),
          }),
        }),
        React.createElement(FieldAny, {
          label: "LOCAL CATEGORY FILTER",
          labelClassName: "gov-filter-label",
          children: React.createElement("select", {
            style: SELECT,
            value: listCategoryFilter,
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setListCategoryFilter(e.target.value as GovernanceFilter),
          },
          React.createElement("option", { value: "all" }, "ALL"),
          React.createElement("option", { value: "decision_log" }, "DECISION LOG"),
          React.createElement("option", { value: "authorization" }, "AUTHORIZATION"),
          React.createElement("option", { value: "override" }, "OVERRIDE"),
          ),
        }),
        React.createElement("div", null,
          React.createElement("div", { style: LABEL, className: "gov-filter-label" }, "LOCAL CHUNK SIZE"),
          renderChunkControls("governance/list", listChunkSize, setListChunkSize),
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

  const detailSurface = selectedRecord
    ? React.createElement(
      "div",
      { id: "governance-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_HEAD },
        React.createElement("div", { style: { ...LABEL, minWidth: 0, flex: "1 1 auto", ...TOKEN_WRAP } }, `Selected ${selectedRecordDisplayLabel}`),
        React.createElement("div", { style: PAGE_TEXT }, `RAW ID ${selectedRecord.identity}`),
      ),
      React.createElement("div", { style: SURFACE_BODY },
        !isSplitView && React.createElement("button", { type: "button", style: BTN, onClick: handleBackToList }, "Back to List"),
        React.createElement("div", { style: SUMMARY_META }, `CATEGORY ${selectedRecord.kind}`),
        React.createElement("div", { style: SUMMARY_META }, `TIMESTAMP ${selectedRecord.timestamp || "-"}`),
        useMobileDetailTraceCards
          ? React.createElement("div", { style: TRACE_CARD_STACK, "data-trace-layout": "stacked-cards" },
            ...selectedFieldOrder.map((fieldName) => React.createElement("div", { key: fieldName, style: TRACE_CARD },
              React.createElement("div", { style: TRACE_CARD_FIELD },
                React.createElement("div", { style: LABEL }, formatDisplayLabel(fieldName)),
                React.createElement("div", { style: TRACE_CARD_VALUE }, String(selectedRecord.record[fieldName] ?? "")),
              ),
            )),
          )
          : React.createElement("div", { style: { overflowX: "auto", minWidth: 0 } },
            React.createElement("table", { style: DETAIL_TABLE, className: "gov-detail-table" },
              React.createElement("thead", null,
                React.createElement("tr", null,
                  React.createElement("th", { style: DETAIL_TH }, "FIELD"),
                  React.createElement("th", { style: DETAIL_TH }, "VALUE"),
                ),
              ),
              React.createElement("tbody", null,
                ...selectedFieldOrder.map((fieldName) => React.createElement("tr", { key: fieldName },
                  React.createElement("td", { style: DETAIL_TD }, formatDisplayLabel(fieldName)),
                  React.createElement("td", { style: DETAIL_TD }, String(selectedRecord.record[fieldName] ?? "")),
                )),
              ),
            ),
          ),
        React.createElement(
          "button",
          {
            type: "button",
            style: SMALL_BTN,
            onClick: () => setDetailRawExpanded((value) => !value),
          },
          detailRawExpanded ? "Hide Raw" : "Show Raw",
        ),
        detailRawExpanded && React.createElement("pre", { style: PRE }, JSON.stringify(selectedRecord.record, null, 2)),
      ),
    )
    : React.createElement(
      "div",
      { id: "governance-detail-surface", style: SURFACE_FRAME },
      React.createElement("div", { style: SURFACE_HEAD },
        React.createElement("div", { style: LABEL }, "DETAIL"),
      ),
      React.createElement("div", { style: SURFACE_BODY },
        React.createElement(EmptyStatePanel, {
          text: "Select a governance record",
          prompt: "MASTER LIST →",
          style: { minHeight: "132px" },
        }),
      ),
    );

  const governanceNavigationSurface = isSplitView
    ? React.createElement("div", { style: MASTER_DETAIL_SPLIT }, listSurface, detailSurface)
    : mobileScreenMode === "detail" && selectedRecordIdentity
      ? detailSurface
      : listSurface;

  return React.createElement("div", { style: CONTAINER },
    React.createElement("style", null, RESPONSIVE_CSS),
    headerEl,
    React.createElement(CardAny, null,
      React.createElement("div", { style: { ...CARD_WRAPPER, minWidth: 0 }, className: "gov-card-wrap" },
        React.createElement(SectionAny, { title: "GOVERNANCE DECISION CONFIRMATION", style: { marginBottom: 0 } },
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("log_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlLogId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlLogId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("actor_role"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlActor, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlActor(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("action_type"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlAction, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlAction(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_FULL },
            React.createElement(FieldAny, { label: formatDisplayLabel("action_description"), children: React.createElement("textarea", { className: "gov-textarea", style: TEXTAREA, value: dlDescription, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setDlDescription(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_FULL },
            React.createElement(FieldAny, { label: formatDisplayLabel("justification_text"), children: React.createElement("textarea", { className: "gov-textarea", style: TEXTAREA, value: dlJustification, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setDlJustification(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("entity_reference_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlEntityRefId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlEntityRefId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("entity_reference_type"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlEntityRefType, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlEntityRefType(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("timestamp"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: dlTimestamp, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDlTimestamp(e.target.value) }) }),
          ),
          React.createElement("button", { className: "gov-action-button", style: BTN_PRIMARY, onClick: handleDecision }, "Confirm Decision"),
        ),

        React.createElement(SectionAny, { title: "GOVERNANCE AUTHORIZATION CONFIRMATION", style: { marginBottom: 0 } },
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("authorization_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("actor_role"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authActor, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthActor(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("action_type"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authAction, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthAction(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("target_entity_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authTargetId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthTargetId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("target_entity_type"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authTargetType, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthTargetType(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("timestamp"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: authTimestamp, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuthTimestamp(e.target.value) }) }),
          ),
          React.createElement("button", { className: "gov-action-button", style: BTN_PRIMARY, onClick: handleAuth }, "Confirm Authorization"),
        ),

        React.createElement(SectionAny, { title: "GOVERNANCE OVERRIDE CONFIRMATION", style: { marginBottom: 0 } },
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("override_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: ovrId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setOvrId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("actor_role"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: ovrActor, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setOvrActor(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("timestamp"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: ovrTimestamp, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setOvrTimestamp(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_FULL },
            React.createElement(FieldAny, { label: formatDisplayLabel("justification_text"), children: React.createElement("textarea", { className: "gov-textarea", style: TEXTAREA, value: ovrJustification, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setOvrJustification(e.target.value) }) }),
          ),
          React.createElement("div", { style: GRID_3, className: "gov-form-grid" },
            React.createElement(FieldAny, { label: formatDisplayLabel("target_entity_id"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: ovrTargetId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setOvrTargetId(e.target.value) }) }),
            React.createElement(FieldAny, { label: formatDisplayLabel("target_entity_type"), children: React.createElement("input", { className: "gov-input", style: INPUT, value: ovrTargetType, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setOvrTargetType(e.target.value) }) }),
          ),
          React.createElement("button", { className: "gov-action-button", style: BTN_PRIMARY, onClick: handleOverride }, "Confirm Override"),
        ),

        React.createElement(SectionAny, { title: "GOVERNANCE EVENT LIST VIEW", style: { marginBottom: 0 } }, governanceNavigationSurface),
        sourceSyncStatusEl,
      ),
    ),
    status && React.createElement("div", { style: STATUS_LINE }, status),
  );
}
