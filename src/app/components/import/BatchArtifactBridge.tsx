import React, { useState } from "react";
import type { TabularImportBatch, BatchArtifactLink } from "./tabularImportTypes.js";
import type { DemoImportWorkspace, DemoImportWorkspaceArtifact } from "./demoImportStorage.js";
import { DEMO_FIXTURES, loadFixture } from "./loadFixture.js";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

type FixtureArtifactType = "FilingOutput" | "AuditEvidencePackage" | "Combined";

interface BatchArtifactBridgeProps {
  batch: TabularImportBatch;
  workspace: DemoImportWorkspace | null;
  batchArtifactLink: BatchArtifactLink | null;
  onLoadFixture: (fixtureType: FixtureArtifactType, fixturePath: string, fixtureLabel: string) => Promise<string | null>;
  onAttach: (workspaceId: string, artifactType: FixtureArtifactType) => void;
}

const S = {
  wrapper: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: spacing[4] as string,
    marginBottom: spacing[3] as string,
  } as React.CSSProperties,
  col: {
    display: "flex",
    flexDirection: "column" as const,
    gap: spacing[2] as string,
  } as React.CSSProperties,
  subsectionTitle: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    marginBottom: spacing[1] as string,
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
    minWidth: "80px",
    flexShrink: 0,
  } as React.CSSProperties,
  value: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.ink,
    wordBreak: "break-all" as const,
  } as React.CSSProperties,
  select: {
    border: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[3]}`,
    background: colors.paper2,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.ink,
    borderRadius: borderRadius.sm,
    appearance: "none" as const,
    WebkitAppearance: "none" as const,
    outline: "none",
    width: "100%",
  } as React.CSSProperties,
  loadBtn: {
    border: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.paper2,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
    appearance: "none" as const,
    WebkitAppearance: "none" as const,
    outline: "none",
  } as React.CSSProperties,
  loadBtnDisabled: {
    opacity: 0.5,
    cursor: "not-allowed" as const,
  } as React.CSSProperties,
  attachBtn: {
    border: `1px solid ${colors.line}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.paper2,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    borderRadius: borderRadius.sm,
    color: colors.inkSoft,
    appearance: "none" as const,
    WebkitAppearance: "none" as const,
    outline: "none",
  } as React.CSSProperties,
  attachBtnDisabled: {
    opacity: 0.5,
    cursor: "not-allowed" as const,
  } as React.CSSProperties,
  loadedMsg: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkSoft,
  } as React.CSSProperties,
  errorMsg: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkSoft,
  } as React.CSSProperties,
  emptyNote: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
  disclaimer: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    marginBottom: spacing[3] as string,
    lineHeight: "1.5",
  } as React.CSSProperties,
  separationSignal: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    padding: "2px 6px",
    border: `1px solid ${colors.line}`,
    background: colors.paper2,
    borderRadius: borderRadius.sm,
  } as React.CSSProperties,
  controlsRow: {
    display: "flex",
    gap: spacing[2] as string,
    alignItems: "center",
  } as React.CSSProperties,
};

export function BatchArtifactBridge({
  batch,
  workspace,
  batchArtifactLink,
  onLoadFixture,
  onAttach,
}: BatchArtifactBridgeProps): React.ReactElement {
  const [fixtureIdx, setFixtureIdx] = useState(0);
  const [attachIdx, setAttachIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadedMsg, setLoadedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasArtifacts = workspace !== null && workspace.artifacts.length > 0;

  const handleLoad = async () => {
    if (loading) return;
    const fixture = DEMO_FIXTURES[fixtureIdx];
    if (!fixture) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await onLoadFixture(fixture.type, fixture.path, fixture.label);
      if (result) {
        setLoadedMsg(result);
      } else {
        setErrorMsg("Failed to load demo artifact");
      }
    } catch {
      setErrorMsg("Failed to load demo artifact");
    } finally {
      setLoading(false);
    }
  };

  const handleAttach = () => {
    if (!hasArtifacts || !workspace) return;
    const artifact = workspace.artifacts[attachIdx];
    if (!artifact) return;
    onAttach(artifact.workspaceId, artifact.artifactType as FixtureArtifactType);
  };

  const loadBtnStyle = loading ? { ...S.loadBtn, ...S.loadBtnDisabled } : S.loadBtn;
  const attachBtnStyle = !hasArtifacts ? { ...S.attachBtn, ...S.attachBtnDisabled } : S.attachBtn;

  return React.createElement(
    SectionAny,
    { title: "BRIDGE", style: { minWidth: 0 } },
    React.createElement("div", { style: S.disclaimer },
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: spacing[2], marginBottom: spacing[2] } as React.CSSProperties },
        React.createElement("span", { style: S.separationSignal }, "SAMPLE"),
      ),
      React.createElement("div", null, "THIS SAMPLE ARTIFACT IS LOADED INDEPENDENTLY FOR DEMONSTRATION."),
      React.createElement("div", null, "IT IS NOT GENERATED FROM THE UPLOADED FILE."),
    ),
    React.createElement("div", { style: S.wrapper },
      React.createElement(
        "div",
        { style: S.col },
        React.createElement("div", { style: S.subsectionTitle }, "LOAD SAMPLE ARTIFACT"),
        React.createElement(
          "div",
          { style: S.controlsRow },
          React.createElement("span", { style: S.label }, "Fixture"),
          React.createElement(
            "select",
            {
              style: S.select,
              value: fixtureIdx,
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                setFixtureIdx(Number(e.target.value));
                setLoadedMsg(null);
                setErrorMsg(null);
              },
            },
            DEMO_FIXTURES.map((f, i) =>
              React.createElement("option", { key: i, value: i }, f.label)
            ),
          ),
        ),
        React.createElement(
          "button",
          { style: loadBtnStyle, onClick: handleLoad, disabled: loading },
          loading ? "Loading..." : "Load Sample Artifact",
        ),
        loadedMsg !== null && React.createElement("div", { style: S.loadedMsg }, loadedMsg),
        errorMsg !== null && React.createElement("div", { style: S.errorMsg }, errorMsg),
      ),
      React.createElement(
        "div",
        { style: S.col },
        React.createElement("div", { style: S.subsectionTitle }, "ATTACH BATCH CONTEXT"),
        hasArtifacts && React.createElement(
          "div",
          { style: S.controlsRow },
          React.createElement("span", { style: S.label }, "Artifact"),
          React.createElement(
            "select",
            {
              style: S.select,
              value: attachIdx,
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => setAttachIdx(Number(e.target.value)),
            },
            workspace!.artifacts.map((a, i) =>
              React.createElement("option", { key: a.workspaceId, value: i }, `${a.workspaceId} (${a.artifactType})`)
            ),
          ),
        ),
        hasArtifacts && React.createElement(
          "button",
          { style: attachBtnStyle, onClick: handleAttach, disabled: !hasArtifacts },
          "Attach Batch Context",
        ),
        !hasArtifacts && React.createElement(
          "div",
          { style: S.emptyNote },
          "No artifacts available. Load a sample artifact or import a JSON file first.",
        ),
        batchArtifactLink !== null && React.createElement(
          React.Fragment,
          null,
          React.createElement(
            "div",
            { style: S.row },
            React.createElement("span", { style: S.label }, "BATCH"),
            React.createElement("span", { style: S.value }, batchArtifactLink.batchId),
          ),
          React.createElement(
            "div",
            { style: S.row },
            React.createElement("span", { style: S.label }, "ARTIFACT"),
            React.createElement("span", { style: S.value }, batchArtifactLink.workspaceId),
          ),
        ),
      ),
    ),
  );
}
