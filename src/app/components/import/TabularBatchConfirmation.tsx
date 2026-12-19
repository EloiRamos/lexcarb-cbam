import React from "react";
import type { TabularImportBatch } from "./tabularImportTypes.js";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

interface TabularBatchConfirmationProps {
  batch: TabularImportBatch;
}

const S = {
  wrapper: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: spacing[4] as string,
    marginBottom: spacing[4] as string,
  } as React.CSSProperties,
  col: {
    display: "flex",
    flexDirection: "column" as const,
    gap: spacing[2] as string,
  } as React.CSSProperties,
  row: {
    display: "flex",
    alignItems: "baseline",
    gap: spacing[3] as string,
    paddingBottom: spacing[1] as string,
    borderBottom: `1px solid ${colors.line}`,
  } as React.CSSProperties,
  label: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    minWidth: "120px",
    flexShrink: 0,
  } as React.CSSProperties,
  value: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.ink,
    wordBreak: "break-all" as const,
  } as React.CSSProperties,
  badge: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    padding: `${spacing[1]} ${spacing[2]}`,
    border: `1px solid ${colors.line}`,
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
    display: "inline-block",
    letterSpacing: typography.letterSpacing.wider,
  } as React.CSSProperties,
};

export function TabularBatchConfirmation({ batch }: TabularBatchConfirmationProps): React.ReactElement {
  const mappedCount = batch.mappedFields.filter(f => f.targetField !== null).length;

  return React.createElement(
    SectionAny,
    { title: "TABULAR BATCH CONFIRMATION", style: { minWidth: 0 } },
    React.createElement("div", { style: S.wrapper },
      React.createElement(
        "div",
        { style: S.col },
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Batch ID"),
          React.createElement("span", { style: S.value }, batch.batchId),
        ),
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Source File"),
          React.createElement("span", { style: S.value }, batch.sourceFileName),
        ),
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Source Format"),
          React.createElement("span", { style: S.value }, batch.sourceFormat),
        ),
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Row Count"),
          React.createElement("span", { style: S.value }, String(batch.rowCount)),
        ),
      ),
      React.createElement(
        "div",
        { style: S.col },
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Mapped Fields"),
          React.createElement("span", { style: S.value }, `${mappedCount} of ${batch.mappedFields.length} columns mapped`),
        ),
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Storage Scope"),
          React.createElement("span", { style: S.badge }, "LOCAL DEMO ONLY"),
        ),
        React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Persistence"),
          React.createElement("span", { style: S.badge }, "EPHEMERAL"),
        ),
      ),
    ),
  );
}
