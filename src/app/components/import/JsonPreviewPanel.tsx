import React from "react";
import type { ParsedCsv } from "../../utils/parseCsv.js";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

const S = {
  pre: {
    background: colors.paper3,
    padding: spacing[3] as string,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    overflow: "auto",
    maxHeight: "320px",
    whiteSpace: "pre-wrap" as const,
    wordBreak: "break-all" as const,
    borderRadius: borderRadius.sm,
    border: `1px solid ${colors.line}`,
    color: colors.ink,
  } as React.CSSProperties,
  note: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkMute,
    marginTop: spacing[2] as string,
  } as React.CSSProperties,
};

const MAX_PREVIEW_ROWS = 10;

function buildRawRows(data: ParsedCsv): readonly Record<string, string>[] {
  return data.rows.map(row => {
    const record: Record<string, string> = {};
    data.headers.forEach((h, i) => {
      record[h] = row[i] ?? "";
    });
    return record;
  });
}

interface JsonPreviewPanelProps {
  data: ParsedCsv;
}

export function JsonPreviewPanel({ data }: JsonPreviewPanelProps): React.ReactElement {
  const allRows = buildRawRows(data);
  const preview = allRows.slice(0, MAX_PREVIEW_ROWS);
  const hasMore = allRows.length > MAX_PREVIEW_ROWS;

  return React.createElement(SectionAny, { title: "JSON PREVIEW", style: { minWidth: 0 } },
    React.createElement("pre", { style: S.pre }, JSON.stringify(preview, null, 2)),
    React.createElement("div", { style: S.note },
      `${allRows.length} row(s)` + (hasMore ? ` (showing first ${MAX_PREVIEW_ROWS})` : ""),
    ),
  );
}
