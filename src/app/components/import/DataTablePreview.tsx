import React from "react";
import type { ParsedCsv } from "../../utils/parseCsv.js";
import type { ColumnMapping } from "./ColumnMapper.js";
import { colors, spacing, typography } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

const S = {
  table: {
    borderCollapse: "collapse" as const,
    width: "100%",
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    borderSpacing: 0,
    tableLayout: "auto" as const,
  } as React.CSSProperties,
  th: {
    borderBottom: `1px solid ${colors.line}`,
    padding: `${spacing[3]} ${spacing[3]}`,
    background: colors.paper2,
    textAlign: "left" as const,
    fontWeight: typography.fontWeight.medium,
    fontSize: "11px",
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.wider,
    color: colors.inkSoft,
    whiteSpace: "nowrap" as const,
    overflowWrap: "anywhere",
  } as React.CSSProperties,
  td: {
    borderBottom: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[3]}`,
    color: colors.ink,
    fontSize: typography.fontSize.sm,
    whiteSpace: "nowrap" as const,
  } as React.CSSProperties,
  note: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkMute,
    marginTop: spacing[2] as string,
  } as React.CSSProperties,
};

const MAX_PREVIEW_ROWS = 50;

interface DataTablePreviewProps {
  data: ParsedCsv;
  mapping?: ColumnMapping;
}

export function DataTablePreview({ data, mapping }: DataTablePreviewProps): React.ReactElement {
  const displayRows = data.rows.slice(0, MAX_PREVIEW_ROWS);
  const hasMore = data.rows.length > MAX_PREVIEW_ROWS;

  const showMapping = mapping !== undefined && Object.keys(mapping).length > 0;

  return React.createElement(SectionAny, { title: "RAW DATA", style: { marginBottom: 0 } },
    React.createElement("div", { style: { overflowX: "auto" as const, minWidth: 0 } },
      React.createElement("table", { style: S.table },
        React.createElement("thead", null,
          React.createElement("tr", null,
            React.createElement("th", { style: S.th }, "#"),
            ...data.headers.map((h, i) => {
              const mapped = mapping?.[i] ?? null;
              const label = showMapping
                ? `${h} → ${mapped ?? "\u2014"}`
                : h;
              return React.createElement("th", { key: i, style: S.th }, label);
            }),
          ),
        ),
        React.createElement("tbody", null,
          ...displayRows.map((row, ri) =>
            React.createElement("tr", { key: ri },
              React.createElement("td", { style: S.td }, String(ri + 1)),
              ...data.headers.map((_h, ci) =>
                React.createElement("td", { key: ci, style: S.td }, row[ci] ?? ""),
              ),
            ),
          ),
        ),
      ),
    ),
    React.createElement("div", { style: S.note },
      `${data.rows.length} row(s)` + (hasMore ? ` (showing first ${MAX_PREVIEW_ROWS})` : ""),
    ),
  );
}
