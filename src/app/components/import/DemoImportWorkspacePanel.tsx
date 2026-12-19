import React from "react";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";
import type { DemoImportWorkspace, DemoImportWorkspaceArtifact } from "./demoImportStorage.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

interface DemoImportWorkspacePanelProps {
  workspace: DemoImportWorkspace;
  onSelectArtifact: (artifact: DemoImportWorkspaceArtifact) => void;
  onClearWorkspace: () => void;
  linkedBatchId?: string | undefined;
}

const S = {
  artifactRow: {
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    gap: spacing[2] as string,
    padding: `${spacing[2]} ${spacing[3]}`,
    border: `1px solid ${colors.line}`,
    borderRadius: borderRadius.sm,
    marginBottom: spacing[2] as string,
    cursor: "pointer",
    background: colors.card,
    transition: "border-color 0.1s, background 0.1s",
  } as React.CSSProperties,
  artifactRowSelected: {
    borderLeft: `3px solid ${colors.ink}`,
    background: colors.paper3,
  } as React.CSSProperties,
  artifactIdCol: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.ink,
    fontWeight: typography.fontWeight.semibold as number,
    whiteSpace: "nowrap" as const,
    alignSelf: "center" as const,
  } as React.CSSProperties,
  artifactDetails: {
    display: "flex",
    flexDirection: "column" as const,
    gap: spacing[1] as string,
    minWidth: 0,
  } as React.CSSProperties,
  detailRow: {
    display: "flex",
    alignItems: "baseline" as const,
    gap: spacing[2] as string,
    minWidth: 0,
  } as React.CSSProperties,
  detailLabel: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    minWidth: "80px",
    flexShrink: 0,
  } as React.CSSProperties,
  detailValue: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkSoft,
    wordBreak: "break-all" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
    minWidth: 0,
  } as React.CSSProperties,
  typeText: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkSoft,
    letterSpacing: typography.letterSpacing.wider,
    display: "inline-block",
  } as React.CSSProperties,
  clearBtn: {
    border: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.paper2,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    marginTop: spacing[3] as string,
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
    appearance: "none" as const,
    WebkitAppearance: "none" as const,
    outline: "none",
  } as React.CSSProperties,
  emptyNote: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
  linkedText: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkSoft,
    letterSpacing: typography.letterSpacing.wider,
    display: "inline-block",
  } as React.CSSProperties,
};

function ArtifactRow({
  artifact,
  selected,
  linkedBatchId,
  onClick,
}: {
  artifact: DemoImportWorkspaceArtifact;
  selected: boolean;
  linkedBatchId?: string | undefined;
  onClick: () => void;
}): React.ReactElement {
  const rowStyle = selected
    ? { ...S.artifactRow, ...S.artifactRowSelected }
    : S.artifactRow;

  return React.createElement(
    "div",
    { style: rowStyle, onClick },
    React.createElement("div", { style: S.artifactIdCol }, artifact.workspaceId),
    React.createElement(
      "div",
      { style: S.artifactDetails },
      React.createElement(
        "div",
        { style: S.detailRow },
        React.createElement("span", { style: S.typeText }, artifact.artifactType),
        React.createElement("span", { style: S.detailValue }, artifact.sourceFileName),
      ),
      artifact.primaryIds.filingId !== null &&
        React.createElement(
          "div",
          { style: S.detailRow },
          React.createElement("span", { style: S.detailLabel }, "Filing ID"),
          React.createElement("span", { style: S.detailValue }, artifact.primaryIds.filingId),
        ),
      artifact.primaryIds.packageId !== null &&
        React.createElement(
          "div",
          { style: S.detailRow },
          React.createElement("span", { style: S.detailLabel }, "Package ID"),
          React.createElement("span", { style: S.detailValue }, artifact.primaryIds.packageId),
        ),
      linkedBatchId !== undefined && selected &&
        React.createElement(
          "div",
          { style: S.detailRow },
          React.createElement("span", { style: S.linkedText }, `Linked: ${linkedBatchId}`),
        ),
    ),
  );
}

export function DemoImportWorkspacePanel({
  workspace,
  onSelectArtifact,
  onClearWorkspace,
  linkedBatchId,
}: DemoImportWorkspacePanelProps): React.ReactElement {
  return React.createElement(
    SectionAny,
    { title: "DEMO WORKSPACE", aux: `${workspace.artifacts.length} artifact${workspace.artifacts.length !== 1 ? "s" : ""}` },
    React.createElement(
      "div",
      null,
      React.createElement("div", { style: { display: "flex", gap: spacing[4] as string, marginBottom: spacing[3] as string } as React.CSSProperties },
        React.createElement("div", null,
          React.createElement("div", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.xs, color: colors.inkFaint, textTransform: "uppercase" as const, letterSpacing: typography.letterSpacing.widest } as React.CSSProperties }, "ARTIFACT COUNT"),
          React.createElement("div", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.sm, color: colors.ink } as React.CSSProperties }, String(workspace.artifacts.length)),
        ),
        workspace.selectedWorkspaceId && React.createElement("div", null,
          React.createElement("div", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.xs, color: colors.inkFaint, textTransform: "uppercase" as const, letterSpacing: typography.letterSpacing.widest } as React.CSSProperties }, "ACTIVE ARTIFACT"),
          React.createElement("div", { style: { fontFamily: typography.fontFamily.mono, fontSize: typography.fontSize.sm, color: colors.ink } as React.CSSProperties }, workspace.selectedWorkspaceId),
        ),
      ),
      workspace.artifacts.length === 0 &&
        React.createElement("div", { style: S.emptyNote }, "No artifacts imported"),
      workspace.artifacts.map(artifact =>
        React.createElement(ArtifactRow, {
          key: artifact.workspaceId,
          artifact,
          selected: workspace.selectedWorkspaceId === artifact.workspaceId,
          linkedBatchId,
          onClick: () => onSelectArtifact(artifact),
        }),
      ),
      React.createElement("button", { style: S.clearBtn, onClick: onClearWorkspace }, "Clear Demo Workspace"),
    ),
  );
}
