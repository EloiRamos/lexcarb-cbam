import React from "react";
import { colors, typography, borderRadius } from "../styles/tokens.js";

type StageState = "not_triggered" | "executing" | "output_available";

const STAGES = [
  { key: "import", label: "Import" },
  { key: "calculation", label: "Calculation" },
  { key: "declaration", label: "Declaration" },
  { key: "filing", label: "Filing" },
  { key: "audit", label: "Audit" },
  { key: "export", label: "Export" },
] as const;

const NODE_SIZE = "var(--psi-node-size, 22px)";
const LINE_WIDTH = "var(--psi-line-width, 32px)";
const PIPELINE_RESPONSIVE_CSS = `
@media (max-width: 1023px) {
  .psi-track {
    --psi-padding: 8px 10px 10px;
    --psi-gap: 6px;
    --psi-label-size: 7px;
  }
}
@media (max-width: 767px) {
  .psi-track {
    overflow-x: auto;
    --psi-node-size: 20px;
    --psi-line-width: 22px;
    --psi-label-size: 7px;
  }
}
`;

function getStageState(stageKey: string, currentStep: string): StageState {
  const stageIndex = STAGES.findIndex(s => s.key === stageKey);
  const currentIndex = STAGES.findIndex(s => s.key === currentStep);
  if (stageIndex < currentIndex) return "output_available";
  if (stageIndex === currentIndex) return "executing";
  return "not_triggered";
}

function getNodeStyle(state: StageState): React.CSSProperties {
  const base: React.CSSProperties = {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: borderRadius.md,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: typography.fontFamily.mono,
    fontSize: "10px",
    flexShrink: 0,
  };
  if (state === "not_triggered") {
    return { ...base, border: `1px solid ${colors.line}`, background: "transparent", color: colors.inkFaint, fontWeight: typography.fontWeight.normal };
  }
  if (state === "executing") {
    return { ...base, border: `1.5px solid ${colors.ink}`, background: colors.ink, color: colors.paper, fontWeight: typography.fontWeight.bold };
  }
  return { ...base, border: `1px solid ${colors.lineStrong}`, background: "transparent", color: colors.inkSoft, fontWeight: typography.fontWeight.medium };
}

function getLabelStyle(state: StageState): React.CSSProperties {
  const base: React.CSSProperties = {
    fontSize: "var(--psi-label-size, 8px)",
    fontFamily: typography.fontFamily.sans,
    letterSpacing: typography.letterSpacing.wider,
    textTransform: "uppercase" as const,
    marginTop: "6px",
    whiteSpace: "nowrap",
    lineHeight: "1",
  };
  if (state === "not_triggered") {
    return { ...base, color: colors.inkFaint };
  }
  if (state === "executing") {
    return { ...base, color: colors.inkMute, fontWeight: typography.fontWeight.medium };
  }
  return { ...base, color: colors.inkFaint };
}

function getLineStyle(leftState: StageState): React.CSSProperties {
  const bg = leftState === "output_available" ? colors.lineStrong : colors.line;
  return {
    width: LINE_WIDTH,
    height: "1px",
    background: bg,
    flexShrink: 0,
    alignSelf: "flex-start",
    marginTop: "8px",
  };
}

interface PipelineStepIndicatorProps {
  currentStep: string;
}

export function PipelineStepIndicator({ currentStep }: PipelineStepIndicatorProps): React.ReactElement {
  return React.createElement("div", {
    className: "psi-track",
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "flex-start",
      padding: "var(--psi-padding, 10px 14px 12px)",
      border: `1px solid ${colors.line}`,
      borderRadius: borderRadius.lg,
      marginBottom: "2px",
      gap: "var(--psi-gap, 8px)",
      background: colors.card,
      minWidth: 0,
      overflowX: "auto",
    } as React.CSSProperties,
  },
    React.createElement("style", null, PIPELINE_RESPONSIVE_CSS),
    ...STAGES.map((stage, i) => {
      const state = getStageState(stage.key, currentStep);
      const elements: React.ReactElement[] = [];

      elements.push(
        React.createElement("div", {
          key: stage.key,
          className: "psi-stage",
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flexShrink: 0,
          } as React.CSSProperties,
        },
          React.createElement("div", { style: getNodeStyle(state), className: "psi-node" }, String(i + 1)),
          React.createElement("div", { style: getLabelStyle(state), className: "psi-label" }, stage.label),
        ),
      );

      if (i < STAGES.length - 1) {
        elements.push(
          React.createElement("div", {
            key: `${stage.key}-line`,
            className: "psi-line",
            style: getLineStyle(state),
          }),
        );
      }

      return elements;
    }).flat(),
  );
}
