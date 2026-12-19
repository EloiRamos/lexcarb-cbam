import React from "react";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

export type ArtifactType = "FilingOutput" | "AuditEvidencePackage" | "Combined";

interface JsonArtifactConfirmationProps {
  workspaceId: string | null;
  artifactType: ArtifactType;
  filingId: string | null;
  packageId: string | null;
  sourceFileName: string;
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
  plainValue: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.inkSoft,
    display: "inline-block",
    letterSpacing: typography.letterSpacing.wider,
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
  divider: {
    border: "none",
    borderTop: `1px solid ${colors.line}`,
    margin: `${spacing[3]} 0`,
  } as React.CSSProperties,
  sectionTitle: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    marginBottom: spacing[1] as string,
  } as React.CSSProperties,
};

export function JsonArtifactConfirmation({
  workspaceId,
  artifactType,
  filingId,
  packageId,
  sourceFileName,
}: JsonArtifactConfirmationProps): React.ReactElement {
  return React.createElement(
    "div",
    null,
    React.createElement(
      SectionAny,
      { title: "JSON ARTIFACT CONFIRMATION", style: { minWidth: 0 } },
      React.createElement(
        "div",
        null,
        React.createElement("div", { style: S.wrapper },
          React.createElement(
            "div",
            { style: S.col },
            workspaceId !== null && React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Workspace ID"),
              React.createElement("span", { style: S.value }, workspaceId)
            ),
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Artifact Type"),
              React.createElement("span", { style: S.value }, artifactType)
            ),
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Import Status"),
              React.createElement("span", { style: S.plainValue }, "Imported")
            ),
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Source File"),
              React.createElement("span", { style: S.value }, sourceFileName)
            ),
          ),
          React.createElement(
            "div",
            { style: S.col },
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Storage Scope"),
              React.createElement("span", { style: S.badge }, "LOCAL DEMO ONLY")
            ),
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Persistence"),
              React.createElement("span", { style: S.badge }, "BROWSER LOCAL")
            ),
            React.createElement(
              "div",
              { style: S.row },
              React.createElement("span", { style: S.label }, "Authority"),
              React.createElement("span", { style: S.badge }, "NONE")
            ),
          ),
        ),
        (filingId !== null || packageId !== null) && React.createElement("hr", { style: S.divider }),
        filingId !== null && React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Filing Output ID"),
          React.createElement("span", { style: S.value }, filingId)
        ),
        packageId !== null && React.createElement(
          "div",
          { style: S.row },
          React.createElement("span", { style: S.label }, "Audit Evidence Package ID"),
          React.createElement("span", { style: S.value }, packageId)
        ),
      ),
    ),
  );
}
