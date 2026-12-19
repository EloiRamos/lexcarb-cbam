import React from "react";
import { Button } from "../ui/Button.js";
import { Section } from "../ui/Card.js";
import { colors, spacing, typography } from "../../styles/tokens.js";

interface EmptyStateProps {
  readonly onImportJson: () => void;
  readonly onLoadDemoDataset: () => void;
  readonly isLoadingDemo: boolean;
  readonly runtimeState: string;
  readonly runtimeMessage: string | null;
  readonly disableActions?: boolean;
}

const S = {
  body: {
    display: "flex",
    flexDirection: "column",
    gap: spacing[3] as string,
    color: colors.inkSoft,
    fontFamily: typography.fontFamily.sans,
    fontSize: typography.fontSize.base,
  } as React.CSSProperties,
  list: {
    margin: 0,
    paddingLeft: spacing[5] as string,
    display: "flex",
    flexDirection: "column",
    gap: spacing[1] as string,
  } as React.CSSProperties,
  actions: {
    display: "flex",
    gap: spacing[3] as string,
    flexWrap: "wrap" as const,
    marginTop: spacing[1] as string,
  } as React.CSSProperties,
  stateLine: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.inkMute,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
};

export function EmptyState(props: EmptyStateProps): React.ReactElement {
  const loadButtonLabel = props.isLoadingDemo
    ? "Loading demo dataset"
    : props.runtimeState === "RESETTING"
      ? "Reset in progress"
      : "Load demo dataset";

  return React.createElement(Section, { title: "ONBOARDING" },
    React.createElement("div", { style: S.body },
      React.createElement("div", null, "No data available."),
      React.createElement("div", null, "You can start by:"),
      React.createElement("ul", { style: S.list },
        React.createElement("li", null, "Importing a JSON artifact"),
        React.createElement("li", null, "Loading a demo dataset"),
      ),
      React.createElement("div", { style: S.stateLine }, `Runtime state: ${props.runtimeState}`),
      props.runtimeMessage !== null && React.createElement("div", { style: S.stateLine }, props.runtimeMessage),
      React.createElement("div", { style: S.actions },
        React.createElement(Button, {
          variant: "primary",
          onClick: props.onImportJson,
          disabled: props.disableActions === true || props.isLoadingDemo,
          children: "Import JSON",
        }),
        React.createElement(Button, {
          variant: "secondary",
          onClick: props.onLoadDemoDataset,
          disabled: props.isLoadingDemo || props.disableActions === true,
          children: loadButtonLabel,
        }),
      ),
    ),
  );
}
