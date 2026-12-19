import React, { useEffect, useState, useCallback, useLayoutEffect, useRef } from "react";
import { useApi } from "../hooks/useApi.js";
import { EmptyStatePanel, Section } from "./ui/Card.js";
import { colors, typography, spacing, borderRadius } from "../styles/tokens.js";
import { formatDisplayLabel } from "../utils/formatDisplayLabel.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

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

const GRID_3: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: spacing[2],
  marginBottom: spacing[3],
};

const ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
};

const TRACE: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing[2],
  marginBottom: spacing[3],
  fontSize: typography.fontSize.xs,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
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
};

const TABLE: React.CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  tableLayout: "fixed",
};

const TH: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
  color: colors.inkMute,
  fontWeight: typography.fontWeight.medium,
  textAlign: "left",
  padding: `${spacing[3]} ${spacing[3]}`,
  borderBottom: `1px solid ${colors.line}`,
};

const TD: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.base,
  lineHeight: 1.45,
  color: colors.ink,
  padding: `${spacing[2]} ${spacing[3]}`,
  borderBottom: `1px solid ${colors.line}`,
  minWidth: 0,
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
  marginBottom: spacing[2],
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
  padding: "8px 16px",
  minHeight: "40px",
  textDecoration: "none",
  borderRadius: borderRadius.sm,
};

const PRE: React.CSSProperties = {
  background: colors.paper3,
  padding: spacing[3],
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.sm,
  overflowX: "auto",
  overflowY: "hidden",
  whiteSpace: "pre-wrap" as const,
  ...TOKEN_WRAP,
  borderRadius: borderRadius.sm,
  border: `1px solid ${colors.line}`,
};

const HASH_BLOCK: React.CSSProperties = {
  fontFamily: typography.fontFamily.mono,
  fontSize: "12px",
  color: colors.inkMute,
  lineHeight: 1.45,
  padding: `${spacing[2]} ${spacing[3]}`,
  background: colors.paper2,
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  ...TOKEN_WRAP,
};

const SOURCE_TAG: React.CSSProperties = {
  fontSize: typography.fontSize.xs,
  fontFamily: typography.fontFamily.mono,
  color: colors.inkFaint,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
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

const CHECKBOX_ROW: React.CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  gap: spacing[2],
  padding: "4px 0",
  minWidth: 0,
};

const FIELD_ROW: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  minWidth: 0,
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

const INDEX_BAR: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: spacing[2],
  marginBottom: spacing[4],
};

const INDEX_LINK: React.CSSProperties = {
  ...BTN,
  marginBottom: 0,
  textDecoration: "none",
  display: "inline-flex",
  alignItems: "center",
};

const CHIPS: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap" as const,
  gap: spacing[2],
};

const CHIP: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  padding: "6px 12px",
  borderRadius: borderRadius.sm,
  background: colors.paper,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
  fontSize: typography.fontSize.xs,
  letterSpacing: typography.letterSpacing.widest,
  textTransform: "uppercase" as const,
  cursor: "pointer",
  minHeight: "36px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const CHIP_ACTIVE: React.CSSProperties = {
  ...CHIP,
  border: `1px solid ${colors.ink}`,
  background: colors.ink,
  color: colors.paper,
};

const TOOLBAR: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.55fr) minmax(170px, 1fr) minmax(170px, 1fr)",
  gap: spacing[2],
  alignItems: "end",
  marginBottom: spacing[2],
};

const CONTROLS_ROW: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: spacing[2],
  marginBottom: spacing[2],
  flexWrap: "wrap" as const,
};

const SCROLL_REGION: React.CSSProperties = {
  maxHeight: "240px",
  overflowY: "auto",
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper,
  minWidth: 0,
};

const MASTER_DETAIL_SPLIT: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(360px, 43%) minmax(0, 1fr)",
  gap: spacing[4],
  minWidth: 0,
  alignItems: "stretch",
};

const SPLIT_PANEL: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
};

const SPLIT_PANEL_SCROLL: React.CSSProperties = {
  flex: 1,
  overflow: "visible",
  padding: spacing[2],
  minWidth: 0,
};

const MOBILE_SCREEN: React.CSSProperties = {
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.sm,
  background: colors.paper,
  minWidth: 0,
  padding: spacing[3],
};

const STICKY_HEADER: React.CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 2,
  background: colors.paper,
  borderBottom: `1px solid ${colors.line}`,
  padding: `${spacing[2]} ${spacing[3]}`,
  fontSize: typography.fontSize.xs,
  color: colors.inkMute,
  fontFamily: typography.fontFamily.mono,
  textTransform: "uppercase" as const,
  letterSpacing: typography.letterSpacing.widest,
};

const SUMMARY_BLOCK: React.CSSProperties = {
  ...STATUS_LINE,
  marginTop: 0,
  marginBottom: spacing[2],
};

const LIST_ROW_BUTTON: React.CSSProperties = {
  width: "100%",
  textAlign: "left" as const,
  border: `1px solid ${colors.line}`,
  borderRadius: borderRadius.md,
  background: colors.paper,
  padding: `${spacing[2]} ${spacing[3]}`,
  display: "flex",
  flexDirection: "column",
  gap: spacing[1],
  cursor: "pointer",
  minWidth: 0,
};

const LIST_ROW_BUTTON_ACTIVE: React.CSSProperties = {
  ...LIST_ROW_BUTTON,
  border: `1px solid ${colors.ink}`,
  background: colors.paper2,
};

const RESPONSIVE_CSS = `
.audit-screen-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 20px;
}
.audit-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.audit-gen-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.audit-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(170px, 1fr) minmax(170px, 1fr);
  gap: 8px;
  align-items: end;
}
.audit-toolbar > div {
  min-width: 0;
}
.audit-toolbar .audit-filter-label {
  white-space: normal;
  overflow-wrap: break-word;
  word-break: break-word;
}
.audit-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.audit-summary-row {
  min-height: 66px;
}
.audit-table {
  table-layout: fixed;
  width: 100%;
}
.audit-table td,
.audit-table th {
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: normal;
  hyphens: none;
}
@media (max-width: 1279px) {
  .audit-toolbar {
    grid-template-columns: minmax(0, 1fr) minmax(160px, 1fr);
  }
  .audit-toolbar > :last-child {
    grid-column: 1 / -1;
  }
}
@media (max-width: 767px) {
  .audit-screen-head {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .audit-screen-head .audit-meta {
    text-align: left;
  }
  .audit-screen-head .audit-title {
    font-size: 20px;
  }
  .audit-grid-3,
  .audit-gen-grid,
  .audit-toolbar {
    grid-template-columns: 1fr !important;
  }
  .audit-chip-row {
    gap: 6px;
  }
  .audit-chip-row button {
    min-height: 38px;
  }
  .audit-summary-row {
    min-height: 74px;
  }
}
`;

type SectionFilter = "all" | "decisions" | "auths" | "overrides";
type ArtifactFilter = "all" | "core" | "decision_log" | "authorization" | "override";
type MobileScreenMode = "list" | "detail";
type ListStateSnapshot = {
  readonly packageQuery: string;
  readonly packageChunkSize: number;
  readonly packagePage: number;
  readonly artifactQuery: string;
  readonly artifactFilter: ArtifactFilter;
  readonly artifactChunkSize: number;
  readonly listScrollTop: number;
  readonly lastSelectedPackageSelectionKey: string | null;
};

const CHUNK_OPTIONS = [10, 25, 50] as const;
const GOVERNANCE_SECTIONS_COLLAPSED_BY_DEFAULT = new Set<string>(["decisions", "auths", "overrides"]);
const AUDIT_LIST_ROUTE = "#audit/list";
const AUDIT_DETAIL_ROUTE_PREFIX = "#audit/detail/";
const TABLET_SPLIT_MIN_WIDTH = 880;
const SOURCE_REFRESH_RETRY_DELAY_MS = 180;

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function parseAuditRoute(hashValue: string): {
  readonly screen: MobileScreenMode;
  readonly selectedPackageId: string | null;
} {
  if (hashValue.startsWith(AUDIT_DETAIL_ROUTE_PREFIX)) {
    const rawId = hashValue.slice(AUDIT_DETAIL_ROUTE_PREFIX.length);
    const packageId = decodeURIComponent(rawId);
    if (packageId) {
      return { screen: "detail", selectedPackageId: packageId };
    }
  }
  return { screen: "list", selectedPackageId: null };
}

function buildAuditDetailRoute(packageId: string): string {
  return `${AUDIT_DETAIL_ROUTE_PREFIX}${encodeURIComponent(packageId)}`;
}

function buildPackageSelectionKey(
  packageId: string,
  createdAt: string,
  integrityHash: string,
  sourceIndex: number,
): string {
  return `${packageId}::${createdAt}::${integrityHash}::${sourceIndex}`;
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

function extractHashLabel(value: string): string {
  const normalized = String(value ?? "");
  if (!normalized) {
    return "";
  }
  return normalized.slice(0, 6);
}

function buildDeterministicDisplayLabel(input: {
  readonly id: string;
  readonly sourceIndex: number;
  readonly createdAt?: string;
  readonly integrityHash?: string;
  readonly entryPrefix?: string;
}): string {
  const compactId = compactIdentifier(input.id);
  const createdLabel = extractDateLabel(input.createdAt ?? "");
  const hashLabel = extractHashLabel(input.integrityHash ?? "");
  const entryPrefix = input.entryPrefix ?? "Entry";
  const entryOrdinal = String(input.sourceIndex + 1).padStart(2, "0");
  const parts = [compactId];

  if (createdLabel) {
    parts.push(createdLabel);
  }
  if (hashLabel) {
    parts.push(`Hash ${hashLabel}`);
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

export function AuditPackageViewer(): React.ReactElement {
  const api = useApi();
  const [records, setRecords] = useState<readonly Record<string, unknown>[]>([]);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const [filingOutputs, setFilingOutputs] = useState<readonly Record<string, unknown>[]>([]);
  const [calculations, setCalculations] = useState<readonly Record<string, unknown>[]>([]);
  const [allDecisions, setAllDecisions] = useState<readonly Record<string, unknown>[]>([]);
  const [allAuths, setAllAuths] = useState<readonly Record<string, unknown>[]>([]);
  const [allOverrides, setAllOverrides] = useState<readonly Record<string, unknown>[]>([]);
  const [sourceSyncState, setSourceSyncState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const [selectedFilingId, setSelectedFilingId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [supersedesRecordId, setSupersedesRecordId] = useState("");
  const [supersededAt, setSupersededAt] = useState("");
  const [selectedDecisionIds, setSelectedDecisionIds] = useState<Set<string>>(new Set());
  const [selectedAuthIds, setSelectedAuthIds] = useState<Set<string>>(new Set());
  const [selectedOverrideIds, setSelectedOverrideIds] = useState<Set<string>>(new Set());
  const [governanceExplicit, setGovernanceExplicit] = useState(false);
  const [genStatus, setGenStatus] = useState<string | null>(null);

  const [governanceQuery, setGovernanceQuery] = useState("");
  const [governanceSectionFilter, setGovernanceSectionFilter] = useState<SectionFilter>("all");
  const [governanceSelectedOnly, setGovernanceSelectedOnly] = useState(false);
  const [artifactQuery, setArtifactQuery] = useState("");
  const [artifactFilter, setArtifactFilter] = useState<ArtifactFilter>("all");
  const [packageQuery, setPackageQuery] = useState("");

  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set(GOVERNANCE_SECTIONS_COLLAPSED_BY_DEFAULT));
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedPackageSelectionKey, setSelectedPackageSelectionKey] = useState<string | null>(null);
  const [mobileScreenMode, setMobileScreenMode] = useState<MobileScreenMode>("list");
  const [viewportWidth, setViewportWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return 1024;
    }
    return window.innerWidth;
  });
  const [listStateSnapshot, setListStateSnapshot] = useState<ListStateSnapshot>({
    packageQuery: "",
    packageChunkSize: 10,
    packagePage: 0,
    artifactQuery: "",
    artifactFilter: "all",
    artifactChunkSize: 10,
    listScrollTop: 0,
    lastSelectedPackageSelectionKey: null,
  });
  const [governanceChunkSize, setGovernanceChunkSize] = useState<number>(25);
  const [packageChunkSize, setPackageChunkSize] = useState<number>(10);
  const [artifactChunkSize, setArtifactChunkSize] = useState<number>(10);

  const [decisionPage, setDecisionPage] = useState(0);
  const [authPage, setAuthPage] = useState(0);
  const [overridePage, setOverridePage] = useState(0);
  const [packagePage, setPackagePage] = useState(0);
  const [artifactPageByPackage, setArtifactPageByPackage] = useState<Record<string, number>>({});
  const [expandedArtifactRows, setExpandedArtifactRows] = useState<Set<string>>(new Set());
  const listSurfaceRef = useRef<HTMLDivElement | null>(null);
  const pendingListRestoreRef = useRef(false);

  const refreshAll = useCallback(async () => {
    setSourceSyncState((prev) => (prev === "ready" ? prev : "loading"));

    const loadCollections = async (): Promise<void> => {
      const [nextRecords, nextFilings, nextCalculations, nextDecisions, nextAuths, nextOverrides] = await Promise.all([
        api.getAllAuditPackages(),
        api.getAllFilings(),
        api.getAllCalculations(),
        api.getAllDecisions(),
        api.getAllAuthorizations(),
        api.getAllOverrides(),
      ]);
      setRecords(Array.isArray(nextRecords) ? nextRecords : []);
      setFilingOutputs(Array.isArray(nextFilings) ? nextFilings : []);
      setCalculations(Array.isArray(nextCalculations) ? nextCalculations : []);
      setAllDecisions(Array.isArray(nextDecisions) ? nextDecisions : []);
      setAllAuths(Array.isArray(nextAuths) ? nextAuths : []);
      setAllOverrides(Array.isArray(nextOverrides) ? nextOverrides : []);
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
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const onSourceChanged = () => { void refreshAll(); };
    window.addEventListener("filing-output-created", onSourceChanged);
    window.addEventListener("audit-package-created", onSourceChanged);
    window.addEventListener("demo-runtime-state-updated", onSourceChanged);
    return () => {
      window.removeEventListener("filing-output-created", onSourceChanged);
      window.removeEventListener("audit-package-created", onSourceChanged);
      window.removeEventListener("demo-runtime-state-updated", onSourceChanged);
    };
  }, [refreshAll]);

  useEffect(() => {
    setDecisionPage(0);
    setAuthPage(0);
    setOverridePage(0);
  }, [governanceQuery, governanceSelectedOnly, governanceSectionFilter, governanceChunkSize]);

  useEffect(() => {
    setPackagePage(0);
  }, [packageQuery, packageChunkSize]);

  useEffect(() => {
    setArtifactPageByPackage({});
  }, [artifactQuery, artifactFilter, artifactChunkSize]);

  const isMobileViewport = viewportWidth <= 767;
  const isTabletViewport = viewportWidth >= 768 && viewportWidth <= 1023;
  const isSplitView = viewportWidth >= 1024 || (isTabletViewport && viewportWidth >= TABLET_SPLIT_MIN_WIDTH);
  const useMobileDetailTraceCards = isMobileViewport && !isSplitView;

  const setAuditRouteHash = useCallback((nextHash: string) => {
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
      const parsed = parseAuditRoute(window.location.hash || "");
      setMobileScreenMode(parsed.screen);
      setSelectedPackageId(parsed.selectedPackageId);
    };
    applyRoute();
    window.addEventListener("hashchange", applyRoute);
    return () => {
      window.removeEventListener("hashchange", applyRoute);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (isSplitView) {
      if (selectedPackageId) {
        setAuditRouteHash(buildAuditDetailRoute(selectedPackageId));
      } else {
        setAuditRouteHash(AUDIT_LIST_ROUTE);
      }
      return;
    }
    if (mobileScreenMode === "detail" && selectedPackageId) {
      setAuditRouteHash(buildAuditDetailRoute(selectedPackageId));
    } else {
      setAuditRouteHash(AUDIT_LIST_ROUTE);
    }
  }, [isSplitView, mobileScreenMode, selectedPackageId, setAuditRouteHash]);

  const toggleRaw = (index: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const toggleSection = (sectionKey: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionKey)) {
        next.delete(sectionKey);
      } else {
        next.add(sectionKey);
      }
      return next;
    });
  };

  const selectedFiling = filingOutputs.find(f => String(f["filing_id"]) === selectedFilingId);
  const selectedFilingSourceIndex = selectedFiling ? filingOutputs.indexOf(selectedFiling) : -1;
  const resolvedCalculation = selectedFiling && selectedFiling["calculation_run_id"]
    ? calculations.find(c => String(c["calculation_id"]) === String(selectedFiling["calculation_run_id"]))
    : undefined;
  const resolvedCalculationSourceIndex = resolvedCalculation ? calculations.indexOf(resolvedCalculation) : -1;
  const resolvedCalculationDisplayLabel = resolvedCalculation
    ? buildDeterministicDisplayLabel({
      id: String(resolvedCalculation["calculation_id"] ?? ""),
      sourceIndex: resolvedCalculationSourceIndex >= 0 ? resolvedCalculationSourceIndex : 0,
      createdAt: String(resolvedCalculation["created_at"] ?? ""),
      integrityHash: String(resolvedCalculation["integrity_hash"] ?? ""),
      entryPrefix: "Run",
    })
    : "";

  const toggleDecision = (id: string) => {
    setSelectedDecisionIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setGovernanceExplicit(true);
  };

  const toggleAuth = (id: string) => {
    setSelectedAuthIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setGovernanceExplicit(true);
  };

  const toggleOverride = (id: string) => {
    setSelectedOverrideIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setGovernanceExplicit(true);
  };

  const toggleArtifactDetails = (rowKey: string) => {
    setExpandedArtifactRows(prev => {
      const next = new Set(prev);
      if (next.has(rowKey)) {
        next.delete(rowKey);
      } else {
        next.add(rowKey);
      }
      return next;
    });
  };

  const handleExplicitEmptyGovernance = () => {
    setSelectedDecisionIds(new Set());
    setSelectedAuthIds(new Set());
    setSelectedOverrideIds(new Set());
    setGovernanceExplicit(true);
  };

  const handleGenerateAuditPackage = useCallback(async () => {
    try {
      setGenStatus(null);
      if (!selectedFiling) {
        setGenStatus("SELECT A SOURCE FILING OUTPUT");
        return;
      }
      if (!resolvedCalculation) {
        setGenStatus("CALCULATION RUN NOT FOUND FOR SELECTED FILING");
        return;
      }
      if (!packageId || !createdAt) {
        setGenStatus("ALL REQUIRED FIELDS MUST BE PROVIDED");
        return;
      }
      if (!governanceExplicit) {
        setGenStatus("EXPLICITLY SELECT GOVERNANCE RECORDS OR CONFIRM EMPTY SELECTION");
        return;
      }
      const selectedDecisions = allDecisions.filter(d => selectedDecisionIds.has(String(d["log_id"] ?? "")));
      const selectedAuthRecords = allAuths.filter(a => selectedAuthIds.has(String(a["authorization_id"] ?? "")));
      const selectedOverrideRecords = allOverrides.filter(o => selectedOverrideIds.has(String(o["override_id"] ?? "")));
      await api.generateAuditPackage({
        filing_output: selectedFiling,
        calculation_run: resolvedCalculation,
        package_id: packageId,
        created_at: createdAt,
        supersedes_record_id: supersedesRecordId || null,
        superseded_at: supersededAt || null,
        decision_log_entries: selectedDecisions,
        authorization_records: selectedAuthRecords,
        override_justifications: selectedOverrideRecords,
      });
      setGenStatus("AUDIT PACKAGE CREATED");
      setPackageId("");
      setCreatedAt("");
      setSupersedesRecordId("");
      setSupersededAt("");
      setSelectedFilingId("");
      setSelectedDecisionIds(new Set());
      setSelectedAuthIds(new Set());
      setSelectedOverrideIds(new Set());
      setGovernanceExplicit(false);
      await refreshAll();
      window.dispatchEvent(new CustomEvent("audit-package-created"));
    } catch {
      setGenStatus("REQUEST FAILED");
    }
  }, [api, selectedFiling, resolvedCalculation, packageId, createdAt, supersedesRecordId, supersededAt, allDecisions, allAuths, allOverrides, selectedDecisionIds, selectedAuthIds, selectedOverrideIds, governanceExplicit, refreshAll]);

  const filteredDecisions = allDecisions.filter((d) => {
    if (governanceSectionFilter !== "all" && governanceSectionFilter !== "decisions") {
      return false;
    }
    if (governanceSelectedOnly && !selectedDecisionIds.has(String(d["log_id"] ?? ""))) {
      return false;
    }
    return includesQuery(
      [d["log_id"], d["action_type"], d["actor_role"], d["entity_reference_id"], d["timestamp"]],
      governanceQuery,
    );
  });

  const filteredAuths = allAuths.filter((a) => {
    if (governanceSectionFilter !== "all" && governanceSectionFilter !== "auths") {
      return false;
    }
    if (governanceSelectedOnly && !selectedAuthIds.has(String(a["authorization_id"] ?? ""))) {
      return false;
    }
    return includesQuery(
      [a["authorization_id"], a["action_type"], a["actor_role"], a["target_entity_id"], a["timestamp"]],
      governanceQuery,
    );
  });

  const filteredOverrides = allOverrides.filter((o) => {
    if (governanceSectionFilter !== "all" && governanceSectionFilter !== "overrides") {
      return false;
    }
    if (governanceSelectedOnly && !selectedOverrideIds.has(String(o["override_id"] ?? ""))) {
      return false;
    }
    return includesQuery(
      [o["override_id"], o["target_entity_type"], o["actor_role"], o["target_entity_id"], o["timestamp"]],
      governanceQuery,
    );
  });

  const decisionChunk = resolveChunk(filteredDecisions, governanceChunkSize, decisionPage);
  const authChunk = resolveChunk(filteredAuths, governanceChunkSize, authPage);
  const overrideChunk = resolveChunk(filteredOverrides, governanceChunkSize, overridePage);

  const filteredRecords = records.filter((record) => includesQuery(
    [record["package_id"], record["created_at"], record["filing_output_id"], record["calculation_run_id"]],
    packageQuery,
  ));
  const packageChunk = resolveChunk(filteredRecords, packageChunkSize, packagePage);
  const selectedPackageRecordByKey = selectedPackageSelectionKey
    ? records.find((record, sourceIndex) => buildPackageSelectionKey(
      String(record["package_id"] ?? ""),
      String(record["created_at"] ?? ""),
      String(record["integrity_hash"] ?? ""),
      sourceIndex,
    ) === selectedPackageSelectionKey) ?? null
    : null;
  const selectedPackageRecord = selectedPackageRecordByKey
    ?? (selectedPackageId
      ? records.find((record) => String(record["package_id"] ?? "") === selectedPackageId) ?? null
      : null);

  useEffect(() => {
    if (!selectedPackageId) {
      setSelectedPackageSelectionKey(null);
      return;
    }
    const matchingById = records
      .map((record, sourceIndex) => ({
        packageId: String(record["package_id"] ?? ""),
        createdAt: String(record["created_at"] ?? ""),
        integrityHash: String(record["integrity_hash"] ?? ""),
        sourceIndex,
      }))
      .filter((entry) => entry.packageId === selectedPackageId);

    if (matchingById.length === 0) {
      setSelectedPackageSelectionKey(null);
      return;
    }

    if (selectedPackageSelectionKey) {
      const hasCurrentSelection = matchingById.some((entry) => buildPackageSelectionKey(
        entry.packageId,
        entry.createdAt,
        entry.integrityHash,
        entry.sourceIndex,
      ) === selectedPackageSelectionKey);
      if (hasCurrentSelection) {
        return;
      }
    }

    const nextSelection = matchingById[0];
    if (!nextSelection) {
      return;
    }
    setSelectedPackageSelectionKey(buildPackageSelectionKey(
      nextSelection.packageId,
      nextSelection.createdAt,
      nextSelection.integrityHash,
      nextSelection.sourceIndex,
    ));
  }, [records, selectedPackageId, selectedPackageSelectionKey]);

  const buildArtifactRows = (record: Record<string, unknown>) => {
    const filingRef = record["filing_output_id"] ? String(record["filing_output_id"]) : null;
    const calcRef = record["calculation_run_id"] ? String(record["calculation_run_id"]) : null;
    const decisions = record["decision_log_entries"] as readonly Record<string, unknown>[] | undefined;
    const auths = record["authorization_records"] as readonly Record<string, unknown>[] | undefined;
    const overrides = record["override_justifications"] as readonly Record<string, unknown>[] | undefined;

    return [
      filingRef ? { artifact: "filing_output", reference: filingRef, type: "core", source: null as Record<string, unknown> | null } : null,
      calcRef ? { artifact: "calculation_run", reference: calcRef, type: "core", source: null as Record<string, unknown> | null } : null,
      ...(decisions ?? []).map((decision) => ({
        artifact: "decision_log",
        reference: String(decision["log_id"] ?? ""),
        type: String(decision["action_type"] ?? ""),
        source: decision,
      })),
      ...(auths ?? []).map((auth) => ({
        artifact: "authorization",
        reference: String(auth["authorization_id"] ?? ""),
        type: String(auth["action_type"] ?? ""),
        source: auth,
      })),
      ...(overrides ?? []).map((override) => ({
        artifact: "override",
        reference: String(override["override_id"] ?? ""),
        type: String(override["target_entity_type"] ?? ""),
        source: override,
      })),
    ]
      .filter((row): row is { artifact: string; reference: string; type: string; source: Record<string, unknown> | null } => row !== null)
      .filter((row) => {
        if (artifactFilter === "core") {
          if (!(row.artifact === "filing_output" || row.artifact === "calculation_run")) {
            return false;
          }
        } else if (artifactFilter !== "all" && row.artifact !== artifactFilter) {
          return false;
        }
        return includesQuery([row.artifact, row.reference, row.type], artifactQuery);
      });
  };

  const handleSelectPackage = (nextPackageId: string, nextPackageSelectionKey: string) => {
    if (!isSplitView) {
      const listScrollTop = typeof window === "undefined" ? 0 : window.scrollY;
      setListStateSnapshot({
        packageQuery,
        packageChunkSize,
        packagePage: packageChunk.safePage,
        artifactQuery,
        artifactFilter,
        artifactChunkSize,
        listScrollTop,
        lastSelectedPackageSelectionKey: nextPackageSelectionKey,
      });
      setMobileScreenMode("detail");
      setSelectedPackageId(nextPackageId);
      setSelectedPackageSelectionKey(nextPackageSelectionKey);
      setAuditRouteHash(buildAuditDetailRoute(nextPackageId));
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      return;
    }
    setSelectedPackageId(nextPackageId);
    setSelectedPackageSelectionKey(nextPackageSelectionKey);
  };

  const restoreListSnapshot = useCallback(() => {
    setPackageQuery(listStateSnapshot.packageQuery);
    setPackageChunkSize(listStateSnapshot.packageChunkSize);
    setPackagePage(listStateSnapshot.packagePage);
    setArtifactQuery(listStateSnapshot.artifactQuery);
    setArtifactFilter(listStateSnapshot.artifactFilter);
    setArtifactChunkSize(listStateSnapshot.artifactChunkSize);
    setMobileScreenMode("list");
    setSelectedPackageId(null);
    setSelectedPackageSelectionKey(null);
    pendingListRestoreRef.current = true;
  }, [listStateSnapshot]);

  const handleBackToList = () => {
    restoreListSnapshot();
    setAuditRouteHash(AUDIT_LIST_ROUTE);
  };

  useLayoutEffect(() => {
    if (!pendingListRestoreRef.current) {
      return;
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: listStateSnapshot.listScrollTop, behavior: "auto" });
    }
    if (!listSurfaceRef.current) {
      pendingListRestoreRef.current = false;
      return;
    }
    const selectedTrigger = listStateSnapshot.lastSelectedPackageSelectionKey
      ? listSurfaceRef.current.querySelector<HTMLElement>(`[data-package-selection-key="${listStateSnapshot.lastSelectedPackageSelectionKey}"]`)
      : null;
    if (selectedTrigger) {
      selectedTrigger.focus();
    } else {
      listSurfaceRef.current.focus();
    }
    pendingListRestoreRef.current = false;
  }, [listStateSnapshot, packageChunk.safePage]);

  useEffect(() => {
    if (isSplitView) {
      setMobileScreenMode("list");
      return;
    }
    if (mobileScreenMode === "detail" && !selectedPackageId) {
      setMobileScreenMode("list");
    }
  }, [isSplitView, mobileScreenMode, selectedPackageId]);

  const selectionSummary = `Decision ${selectedDecisionIds.size}/${allDecisions.length} · Authorization ${selectedAuthIds.size}/${allAuths.length} · Override ${selectedOverrideIds.size}/${allOverrides.length}`;

  const renderChunkControls = (
    total: number,
    pageCount: number,
    safePage: number,
    onPrev: () => void,
    onNext: () => void,
    label: string,
  ) => React.createElement("div", { style: CONTROLS_ROW },
    React.createElement("div", { style: LABEL }, `${label}: ${total}`),
    React.createElement("div", { style: { display: "flex", alignItems: "center", gap: spacing[2] } },
      React.createElement("button", {
        type: "button",
        style: BTN,
        disabled: safePage <= 0,
        onClick: onPrev,
      }, "Prev"),
      React.createElement("span", { style: { ...LABEL, marginBottom: spacing[2] } }, `${safePage + 1}/${pageCount}`),
      React.createElement("button", {
        type: "button",
        style: BTN,
        disabled: safePage >= pageCount - 1,
        onClick: onNext,
      }, "Next"),
    ),
  );

  const headerEl = React.createElement("header", { style: SCREEN_HEAD, className: "audit-screen-head" },
    React.createElement("div", null,
      React.createElement("div", { style: EYEBROW },
        React.createElement("span", { style: EYEBROW_NUM }, "05"),
        "Audit Packages",
      ),
      React.createElement("h1", { style: SCREEN_TITLE, className: "audit-title" }, "AUDIT PACKAGES"),
    ),
    React.createElement("div", { style: META, className: "audit-meta" },
      React.createElement("div", { style: SEPARATION_SIGNAL }, "OUTPUT"),
      React.createElement("div", null,
        React.createElement("span", { style: { color: colors.inkFaint } }, "Count: "),
        React.createElement("span", { style: { color: colors.ink } }, records.length),
      ),
    ),
  );

  const governanceFilterControls = React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: spacing[2], marginBottom: spacing[2] } },
    React.createElement("div", { style: TOOLBAR, className: "audit-toolbar" },
      React.createElement("div", { style: FIELD_ROW },
        React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "LOCAL GOVERNANCE SEARCH"),
        React.createElement("input", {
          style: INPUT,
          value: governanceQuery,
          placeholder: "search by id/type/timestamp",
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setGovernanceQuery(e.target.value),
        }),
      ),
      React.createElement("div", { style: FIELD_ROW },
        React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "chunk"),
        React.createElement("select", {
          style: SELECT,
          value: String(governanceChunkSize),
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setGovernanceChunkSize(Number(e.target.value)),
        },
        ...CHUNK_OPTIONS.map((size) => React.createElement("option", { key: size, value: String(size) }, `${size}`))),
      ),
      React.createElement("button", {
        type: "button",
        style: governanceSelectedOnly ? CHIP_ACTIVE : CHIP,
        onClick: () => setGovernanceSelectedOnly((prev) => !prev),
      }, governanceSelectedOnly ? "Selected Only" : "All Rows"),
    ),
    React.createElement("div", { style: CHIPS, className: "audit-chip-row" },
      React.createElement("button", {
        type: "button",
        style: governanceSectionFilter === "all" ? CHIP_ACTIVE : CHIP,
        onClick: () => setGovernanceSectionFilter("all"),
      }, "All Sections"),
      React.createElement("button", {
        type: "button",
        style: governanceSectionFilter === "decisions" ? CHIP_ACTIVE : CHIP,
        onClick: () => setGovernanceSectionFilter("decisions"),
      }, "Decisions"),
      React.createElement("button", {
        type: "button",
        style: governanceSectionFilter === "auths" ? CHIP_ACTIVE : CHIP,
        onClick: () => setGovernanceSectionFilter("auths"),
      }, "Authorizations"),
      React.createElement("button", {
        type: "button",
        style: governanceSectionFilter === "overrides" ? CHIP_ACTIVE : CHIP,
        onClick: () => setGovernanceSectionFilter("overrides"),
      }, "Overrides"),
    ),
  );

  const generateSection = React.createElement(SectionAny, { title: "GENERATE AUDIT PACKAGE" },
    React.createElement("div", { id: "audit-generate-section", style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
      React.createElement("div", { style: FIELD_ROW },
        React.createElement("div", { style: LABEL }, "SOURCE FILING OUTPUT"),
        React.createElement("select", { style: SELECT, value: selectedFilingId, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setSelectedFilingId(e.target.value) },
          React.createElement("option", { value: "" }, "-- select filing output --"),
          ...filingOutputs.map((f, i) => {
            const filingId = String(f["filing_id"] ?? "");
            const label = buildDeterministicDisplayLabel({
              id: filingId,
              sourceIndex: i,
              createdAt: String(f["created_at"] ?? ""),
              integrityHash: String(f["integrity_hash"] ?? ""),
              entryPrefix: "Row",
            });
            return React.createElement("option", { key: i, value: filingId }, label);
          }),
        ),
      ),
      resolvedCalculation && React.createElement("div", { style: { ...LABEL, marginBottom: spacing[1] } },
        `RESOLVED CALCULATION: ${resolvedCalculationDisplayLabel}`,
      ),
      selectedFiling && selectedFilingSourceIndex >= 0 && React.createElement("div", { style: { ...LABEL, marginBottom: spacing[1] } },
        `SELECTED FILING: ${buildDeterministicDisplayLabel({
          id: String(selectedFiling["filing_id"] ?? ""),
          sourceIndex: selectedFilingSourceIndex,
          createdAt: String(selectedFiling["created_at"] ?? ""),
          integrityHash: String(selectedFiling["integrity_hash"] ?? ""),
          entryPrefix: "Row",
        })}`,
      ),
      React.createElement("div", { style: GEN_GRID_2, className: "audit-gen-grid" },
        React.createElement("div", { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "package_id"),
          React.createElement("input", { style: INPUT, value: packageId, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPackageId(e.target.value) }),
        ),
        React.createElement("div", { style: FIELD_ROW },
          React.createElement("div", { style: LABEL }, "created_at"),
          React.createElement("input", { style: INPUT, value: createdAt, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCreatedAt(e.target.value) }),
        ),
        React.createElement("label", { style: FIELD_ROW },
          React.createElement("span", { style: LABEL }, "Predecessor ID"),
          React.createElement("input", { style: INPUT, value: supersedesRecordId, onChange: (event: React.ChangeEvent<HTMLInputElement>) => setSupersedesRecordId(event.target.value) }),
        ),
        React.createElement("label", { style: FIELD_ROW },
          React.createElement("span", { style: LABEL }, "Correction timestamp (UTC)"),
          React.createElement("input", { style: INPUT, value: supersededAt, placeholder: "YYYY-MM-DDTHH:mm:ssZ", onChange: (event: React.ChangeEvent<HTMLInputElement>) => setSupersededAt(event.target.value) }),
        ),
      ),
      React.createElement("div", { id: "audit-governance-selection", style: { ...LABEL, marginBottom: spacing[1], marginTop: spacing[2] } }, "GOVERNANCE SOURCE RECORDS"),
      React.createElement("div", { style: SUMMARY_BLOCK }, selectionSummary),
      governanceFilterControls,
      React.createElement("button", {
        style: { ...BTN, marginBottom: spacing[2] },
        onClick: handleExplicitEmptyGovernance,
      }, "Confirm Empty Selection"),
      React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: spacing[2] } },
        React.createElement("div", null,
          React.createElement("button", {
            type: "button",
            style: CHIP,
            onClick: () => toggleSection("decisions"),
          }, collapsedSections.has("decisions") ? "Show Decisions" : "Hide Decisions"),
          !collapsedSections.has("decisions") && React.createElement("div", { style: { marginTop: spacing[2] } },
            renderChunkControls(
              filteredDecisions.length,
              decisionChunk.pageCount,
              decisionChunk.safePage,
              () => setDecisionPage((prev) => Math.max(0, prev - 1)),
              () => setDecisionPage((prev) => prev + 1),
              "Decision Log Entries",
            ),
            React.createElement("div", { style: SCROLL_REGION },
              React.createElement("div", { style: STICKY_HEADER }, "Decision Log Entries"),
              ...decisionChunk.pageRows.map((d, i) =>
                React.createElement("label", { key: `dec-${i}`, style: { ...CHECKBOX_ROW, padding: `${spacing[2]} ${spacing[3]}` } },
                  React.createElement("input", {
                    type: "checkbox",
                    checked: selectedDecisionIds.has(String(d["log_id"] ?? "")),
                    onChange: () => toggleDecision(String(d["log_id"] ?? "")),
                  }),
                  React.createElement("span", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.sm, color: colors.ink, lineHeight: 1.45, ...TOKEN_WRAP } },
                    `${String(d["log_id"] ?? "")} — ${String(d["action_type"] ?? "")}`,
                  ),
                ),
              ),
            ),
          ),
        ),
        React.createElement("div", null,
          React.createElement("button", {
            type: "button",
            style: CHIP,
            onClick: () => toggleSection("auths"),
          }, collapsedSections.has("auths") ? "Show Authorizations" : "Hide Authorizations"),
          !collapsedSections.has("auths") && React.createElement("div", { style: { marginTop: spacing[2] } },
            renderChunkControls(
              filteredAuths.length,
              authChunk.pageCount,
              authChunk.safePage,
              () => setAuthPage((prev) => Math.max(0, prev - 1)),
              () => setAuthPage((prev) => prev + 1),
              "Authorization Records",
            ),
            React.createElement("div", { style: SCROLL_REGION },
              React.createElement("div", { style: STICKY_HEADER }, "Authorization Records"),
              ...authChunk.pageRows.map((a, i) =>
                React.createElement("label", { key: `auth-${i}`, style: { ...CHECKBOX_ROW, padding: `${spacing[2]} ${spacing[3]}` } },
                  React.createElement("input", {
                    type: "checkbox",
                    checked: selectedAuthIds.has(String(a["authorization_id"] ?? "")),
                    onChange: () => toggleAuth(String(a["authorization_id"] ?? "")),
                  }),
                  React.createElement("span", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.sm, color: colors.ink, lineHeight: 1.45, ...TOKEN_WRAP } },
                    `${String(a["authorization_id"] ?? "")} — ${String(a["action_type"] ?? "")}`,
                  ),
                ),
              ),
            ),
          ),
        ),
        React.createElement("div", null,
          React.createElement("button", {
            type: "button",
            style: CHIP,
            onClick: () => toggleSection("overrides"),
          }, collapsedSections.has("overrides") ? "Show Overrides" : "Hide Overrides"),
          !collapsedSections.has("overrides") && React.createElement("div", { style: { marginTop: spacing[2] } },
            renderChunkControls(
              filteredOverrides.length,
              overrideChunk.pageCount,
              overrideChunk.safePage,
              () => setOverridePage((prev) => Math.max(0, prev - 1)),
              () => setOverridePage((prev) => prev + 1),
              "Override Records",
            ),
            React.createElement("div", { style: SCROLL_REGION },
              React.createElement("div", { style: STICKY_HEADER }, "Override Records"),
              ...overrideChunk.pageRows.map((o, i) =>
                React.createElement("label", { key: `ovr-${i}`, style: { ...CHECKBOX_ROW, padding: `${spacing[2]} ${spacing[3]}` } },
                  React.createElement("input", {
                    type: "checkbox",
                    checked: selectedOverrideIds.has(String(o["override_id"] ?? "")),
                    onChange: () => toggleOverride(String(o["override_id"] ?? "")),
                  }),
                  React.createElement("span", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.sm, color: colors.ink, lineHeight: 1.45, ...TOKEN_WRAP } },
                    `${String(o["override_id"] ?? "")} — ${String(o["target_entity_type"] ?? "")}`,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
      React.createElement("button", { style: BTN_PRIMARY, onClick: handleGenerateAuditPackage }, "Generate Audit Package"),
    ),
  );

  const sectionIndex = React.createElement("nav", { style: INDEX_BAR },
    React.createElement("a", { href: "#audit-generate-section", style: INDEX_LINK }, "Generate"),
    React.createElement("a", { href: "#audit-governance-selection", style: INDEX_LINK }, "Governance Lists"),
    React.createElement("a", { href: "#audit-package-list", style: INDEX_LINK }, "Package List"),
  );

  const packageListRows = packageChunk.pageRows.map((record, index) => {
    const packageId = String(record["package_id"] ?? `pkg-${index}`);
    const sourceIndex = records.indexOf(record);
    const resolvedSourceIndex = sourceIndex >= 0 ? sourceIndex : packageChunk.safePage * packageChunkSize + index;
    const packageSelectionKey = buildPackageSelectionKey(
      packageId,
      String(record["created_at"] ?? ""),
      String(record["integrity_hash"] ?? ""),
      resolvedSourceIndex,
    );
    const artifactCount = buildArtifactRows(record).length;
    const decisionCount = Array.isArray(record["decision_log_entries"]) ? record["decision_log_entries"].length : 0;
    const authorizationCount = Array.isArray(record["authorization_records"]) ? record["authorization_records"].length : 0;
    const overrideCount = Array.isArray(record["override_justifications"]) ? record["override_justifications"].length : 0;
    const isActive = selectedPackageSelectionKey === packageSelectionKey;
    const packageDisplayLabel = buildDeterministicDisplayLabel({
      id: packageId,
      sourceIndex: resolvedSourceIndex,
      createdAt: String(record["created_at"] ?? ""),
      integrityHash: String(record["integrity_hash"] ?? ""),
      entryPrefix: "Entry",
    });

    return React.createElement("button", {
      key: packageSelectionKey,
      type: "button",
      style: isActive ? LIST_ROW_BUTTON_ACTIVE : LIST_ROW_BUTTON,
      className: "audit-summary-row",
      onClick: () => handleSelectPackage(packageId, packageSelectionKey),
      "data-package-id": packageId,
      "data-package-selection-key": packageSelectionKey,
    },
    React.createElement("div", { style: TRACE },
      React.createElement("span", null, "Package Summary"),
      React.createElement("span", null, String(record["created_at"] ?? "")),
    ),
    React.createElement("div", { style: VALUE }, packageDisplayLabel),
    React.createElement("div", { style: { ...LABEL, marginBottom: 0, ...TOKEN_WRAP } }, `RAW package_id ${packageId}`),
    React.createElement("div", { style: { ...LABEL, marginBottom: 0 } },
      `Artifacts ${artifactCount} · Decision ${decisionCount} · Authorization ${authorizationCount} · Override ${overrideCount}`,
    ));
  });

  const packageListSurface = React.createElement("div", {
    id: "audit-list-surface",
    ref: listSurfaceRef,
    tabIndex: -1,
    style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 },
  },
  React.createElement("div", { style: TOOLBAR, className: "audit-toolbar" },
    React.createElement("div", { style: FIELD_ROW },
      React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "LOCAL PACKAGE SEARCH"),
      React.createElement("input", {
        style: INPUT,
        value: packageQuery,
        placeholder: "search by package_id/created_at/reference",
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPackageQuery(e.target.value),
      }),
    ),
    React.createElement("div", { style: FIELD_ROW },
      React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "packages/chunk"),
      React.createElement("select", {
        style: SELECT,
        value: String(packageChunkSize),
        onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setPackageChunkSize(Number(e.target.value)),
      }, ...CHUNK_OPTIONS.map((size) => React.createElement("option", { key: size, value: String(size) }, `${size}`))),
    ),
    React.createElement("div", { style: FIELD_ROW },
      React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "artifact/chunk"),
      React.createElement("select", {
        style: SELECT,
        value: String(artifactChunkSize),
        onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setArtifactChunkSize(Number(e.target.value)),
      }, ...CHUNK_OPTIONS.map((size) => React.createElement("option", { key: size, value: String(size) }, `${size}`))),
    ),
  ),
  React.createElement("div", { style: CHIPS, className: "audit-chip-row" },
    React.createElement("button", {
      type: "button",
      style: artifactFilter === "all" ? CHIP_ACTIVE : CHIP,
      onClick: () => setArtifactFilter("all"),
    }, "All Artifacts"),
    React.createElement("button", {
      type: "button",
      style: artifactFilter === "core" ? CHIP_ACTIVE : CHIP,
      onClick: () => setArtifactFilter("core"),
    }, "Core"),
    React.createElement("button", {
      type: "button",
      style: artifactFilter === "decision_log" ? CHIP_ACTIVE : CHIP,
      onClick: () => setArtifactFilter("decision_log"),
    }, "Decision"),
    React.createElement("button", {
      type: "button",
      style: artifactFilter === "authorization" ? CHIP_ACTIVE : CHIP,
      onClick: () => setArtifactFilter("authorization"),
    }, "Authorization"),
    React.createElement("button", {
      type: "button",
      style: artifactFilter === "override" ? CHIP_ACTIVE : CHIP,
      onClick: () => setArtifactFilter("override"),
    }, "Override"),
  ),
  React.createElement("div", { style: FIELD_ROW },
    React.createElement("div", { style: LABEL, className: "audit-filter-label" }, "LOCAL ARTIFACT SEARCH"),
    React.createElement("input", {
      style: INPUT,
      value: artifactQuery,
      placeholder: "search by artifact/reference/type",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => setArtifactQuery(e.target.value),
    }),
  ),
  renderChunkControls(
    filteredRecords.length,
    packageChunk.pageCount,
    packageChunk.safePage,
    () => setPackagePage((prev) => Math.max(0, prev - 1)),
    () => setPackagePage((prev) => prev + 1),
    "Visible packages",
  ),
  React.createElement("div", { style: { ...LABEL, marginBottom: spacing[1] } }, "PACKAGE SUMMARY ROWS"),
  packageListRows.length > 0
    ? React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } }, ...packageListRows)
    : React.createElement(EmptyStatePanel, {
      text: "No records available for current local filters",
      prompt: "INPUT REQUIRED →",
      style: { minHeight: "132px" },
    }),
  );

  const packageDetailSurface = selectedPackageRecord
    ? (() => {
      const packageKey = String(selectedPackageRecord["package_id"] ?? "");
      const selectedSourceIndex = records.indexOf(selectedPackageRecord);
      const resolvedSelectedSourceIndex = selectedSourceIndex >= 0 ? selectedSourceIndex : 0;
      const selectedDetailKey = buildPackageSelectionKey(
        packageKey,
        String(selectedPackageRecord["created_at"] ?? ""),
        String(selectedPackageRecord["integrity_hash"] ?? ""),
        resolvedSelectedSourceIndex,
      );
      const selectedPackageDisplayLabel = buildDeterministicDisplayLabel({
        id: packageKey,
        sourceIndex: resolvedSelectedSourceIndex,
        createdAt: String(selectedPackageRecord["created_at"] ?? ""),
        integrityHash: String(selectedPackageRecord["integrity_hash"] ?? ""),
        entryPrefix: "Entry",
      });
      const artifactRows = buildArtifactRows(selectedPackageRecord);
      const artifactPage = artifactPageByPackage[selectedDetailKey] ?? 0;
      const artifactChunk = resolveChunk(artifactRows, artifactChunkSize, artifactPage);
      const filingRef = selectedPackageRecord["filing_output_id"] ? String(selectedPackageRecord["filing_output_id"]) : null;
      const calcRef = selectedPackageRecord["calculation_run_id"] ? String(selectedPackageRecord["calculation_run_id"]) : null;
      const linkedRefs: string[] = [];
      if (filingRef) linkedRefs.push(`FILING:${filingRef}`);
      if (calcRef) linkedRefs.push(`CR:${calcRef}`);

      return React.createElement("div", { id: "audit-detail-surface", style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
        !isSplitView && React.createElement("button", { type: "button", style: BTN, onClick: handleBackToList }, "Back to List"),
        React.createElement("div", { style: SUMMARY_BLOCK }, `Route ${buildAuditDetailRoute(packageKey)} · Selected ${selectedPackageDisplayLabel}`),
        React.createElement("div", { style: TRACE },
          React.createElement("span", null, "Selected Package"),
          React.createElement("span", null, String(selectedPackageRecord["created_at"] ?? "")),
        ),
        React.createElement("div", { style: GRID_3, className: "audit-grid-3" },
          React.createElement("div", { style: ROW },
            React.createElement("div", { style: LABEL }, formatDisplayLabel("audit_package_id")),
            React.createElement("div", { style: VALUE }, packageKey),
            React.createElement("div", { style: SOURCE_TAG }, "SOURCE: CALCULATION ENGINE"),
          ),
          React.createElement("div", { style: ROW },
            React.createElement("div", { style: LABEL }, formatDisplayLabel("created_at")),
            React.createElement("div", { style: VALUE }, String(selectedPackageRecord["created_at"] ?? "")),
            React.createElement("div", { style: SOURCE_TAG }, "SOURCE: CALCULATION ENGINE"),
          ),
          React.createElement("div", { style: ROW },
            React.createElement("div", { style: LABEL }, formatDisplayLabel("integrity_hash")),
            React.createElement("div", { style: HASH_BLOCK }, String(selectedPackageRecord["integrity_hash"] ?? "")),
            React.createElement("div", { style: SOURCE_TAG }, "SOURCE: CALCULATION ENGINE"),
          ),
        ),
        selectedPackageRecord["supersedes_record_id"] != null && String(selectedPackageRecord["supersedes_record_id"]) !== "" && React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: spacing[2], marginBottom: spacing[2] } as React.CSSProperties },
          React.createElement("div", { style: ROW },
            React.createElement("div", { style: LABEL }, "SUPERSEDES RECORD ID"),
            React.createElement("div", { style: VALUE }, String(selectedPackageRecord["supersedes_record_id"])),
          ),
          selectedPackageRecord["superseded_at"] != null && String(selectedPackageRecord["superseded_at"]) !== "" && React.createElement("div", { style: ROW },
            React.createElement("div", { style: LABEL }, "SUPERSEDED AT"),
            React.createElement("div", { style: VALUE }, String(selectedPackageRecord["superseded_at"])),
          ),
        ),
        linkedRefs.length > 0 && React.createElement("div", { style: { marginBottom: spacing[2] } as React.CSSProperties },
          React.createElement("div", { style: { ...LABEL, marginBottom: spacing[2] } }, "Derived From"),
          React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const } },
            ...linkedRefs.map((ref, index) => React.createElement("span", { key: index, style: TAG }, ref)),
          ),
        ),
        React.createElement("div", { style: { ...LABEL, marginBottom: spacing[2] } }, "AUDIT ARTIFACT LINK VIEW"),
        renderChunkControls(
          artifactRows.length,
          artifactChunk.pageCount,
          artifactChunk.safePage,
          () => setArtifactPageByPackage((prev) => ({ ...prev, [selectedDetailKey]: Math.max(0, artifactChunk.safePage - 1) })),
          () => setArtifactPageByPackage((prev) => ({ ...prev, [selectedDetailKey]: artifactChunk.safePage + 1 })),
          "Visible artifacts",
        ),
        useMobileDetailTraceCards
          ? React.createElement("div", {
            style: TRACE_CARD_STACK,
            "data-trace-layout": "stacked-cards",
          },
          ...artifactChunk.pageRows.map((row, rowIndex) => {
            const rowKey = `${packageKey}-${row.artifact}-${row.reference}-${rowIndex}`;
            const showDetails = expandedArtifactRows.has(rowKey);
            return React.createElement("div", { key: rowKey, style: TRACE_CARD },
              React.createElement("div", { style: { display: "flex", gap: spacing[2], flexWrap: "wrap" as const } },
                React.createElement("span", { style: TAG }, row.artifact),
                React.createElement("span", { style: TAG }, row.type || "N/A"),
              ),
              React.createElement("div", { style: TRACE_CARD_FIELD },
                React.createElement("div", { style: LABEL }, "REFERENCE"),
                React.createElement("div", { style: TRACE_CARD_VALUE }, row.reference || "N/A"),
              ),
              React.createElement("div", { style: TRACE_CARD_FIELD },
                React.createElement("div", { style: LABEL }, "DETAILS"),
                row.source
                  ? React.createElement("button", {
                    type: "button",
                    style: BTN,
                    onClick: () => toggleArtifactDetails(rowKey),
                  }, showDetails ? "Hide" : "Details")
                  : React.createElement("div", { style: TRACE_CARD_VALUE }, "N/A"),
              ),
              row.source && showDetails && React.createElement("pre", { style: PRE }, JSON.stringify(row.source, null, 2)),
            );
          }),
          )
          : React.createElement("table", { style: TABLE, className: "audit-table" },
            React.createElement("thead", null,
              React.createElement("tr", null,
                React.createElement("th", { style: TH }, "artifact"),
                React.createElement("th", { style: TH }, "reference"),
                React.createElement("th", { style: TH }, "type"),
                React.createElement("th", { style: TH }, "details"),
              ),
            ),
            React.createElement("tbody", null,
              ...artifactChunk.pageRows.map((row, rowIndex) => {
                const rowKey = `${packageKey}-${row.artifact}-${row.reference}-${rowIndex}`;
                const showDetails = expandedArtifactRows.has(rowKey);
                return React.createElement(React.Fragment, { key: rowKey },
                  React.createElement("tr", null,
                    React.createElement("td", { style: TD }, row.artifact),
                    React.createElement("td", { style: TD }, row.reference),
                    React.createElement("td", { style: TD }, row.type),
                    React.createElement("td", { style: TD },
                      row.source && React.createElement("button", {
                        type: "button",
                        style: BTN,
                        onClick: () => toggleArtifactDetails(rowKey),
                      }, showDetails ? "Hide" : "Details"),
                    ),
                  ),
                  row.source && showDetails && React.createElement("tr", null,
                    React.createElement("td", { style: TD, colSpan: 4 },
                      React.createElement("pre", { style: PRE }, JSON.stringify(row.source, null, 2)),
                    ),
                  ),
                );
              }),
            ),
          ),
        React.createElement("button", { style: BTN, onClick: () => toggleRaw(resolvedSelectedSourceIndex) },
          expanded.has(resolvedSelectedSourceIndex) ? "Close JSON" : "View JSON",
        ),
        expanded.has(resolvedSelectedSourceIndex)
          && React.createElement("pre", { style: PRE }, JSON.stringify(selectedPackageRecord, null, 2)),
      );
    })()
    : React.createElement(EmptyStatePanel, {
      text: "Select a package to view details",
      prompt: "INPUT REQUIRED →",
      style: { minHeight: "132px" },
    });

  const packageNavigationSurface = isSplitView
    ? React.createElement("div", { style: MASTER_DETAIL_SPLIT },
      React.createElement("div", { style: SPLIT_PANEL },
        React.createElement("div", { style: STICKY_HEADER }, "Master List"),
        React.createElement("div", { style: SPLIT_PANEL_SCROLL }, packageListSurface),
      ),
      React.createElement("div", { style: SPLIT_PANEL },
        React.createElement("div", { style: STICKY_HEADER }, "Detail"),
        React.createElement("div", { style: SPLIT_PANEL_SCROLL }, packageDetailSurface),
      ),
    )
    : mobileScreenMode === "detail" && selectedPackageId
      ? React.createElement("div", {
        style: MOBILE_SCREEN,
      }, packageDetailSurface)
      : React.createElement("div", {
        style: MOBILE_SCREEN,
      }, packageListSurface);

  const sourceSyncStatusEl = sourceSyncState === "error"
    ? React.createElement("div", { style: STATUS_LINE }, "Unable to refresh audit/governance sources. Retry by navigating tabs or using Reset Demo.")
    : null;

  if (records.length === 0) {
    return React.createElement("div", { style: CONTAINER },
      React.createElement("style", null, RESPONSIVE_CSS),
      headerEl,
      sectionIndex,
      generateSection,
      React.createElement(SectionAny, { title: "AUDIT PACKAGE LIST VIEW" },
        React.createElement(EmptyStatePanel, {
          text: "No records available",
          prompt: "INPUT REQUIRED →",
          style: { minHeight: "132px" },
        }),
      ),
      sourceSyncStatusEl,
      genStatus && React.createElement("div", { style: STATUS_LINE }, genStatus),
    );
  }

  return React.createElement("div", { style: CONTAINER },
    React.createElement("style", null, RESPONSIVE_CSS),
    headerEl,
    sectionIndex,
    generateSection,
    genStatus && React.createElement("div", { style: STATUS_LINE }, genStatus),
    React.createElement(SectionAny, { title: "AUDIT PACKAGE LIST VIEW" },
      React.createElement("div", { id: "audit-package-list", style: { display: "flex", flexDirection: "column", gap: spacing[2], minWidth: 0 } },
        React.createElement("div", { style: SUMMARY_BLOCK }, `Route ${selectedPackageId ? buildAuditDetailRoute(selectedPackageId) : AUDIT_LIST_ROUTE}`),
        packageNavigationSurface,
      )
    ),
    sourceSyncStatusEl,
  );
}
