import React from "react";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Section } from "../ui/Card.js";

const SectionAny = Section as unknown as React.ComponentType<any>;

const S = {
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[2],
  } as React.CSSProperties,
  recordCount: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.base,
    color: colors.inkSoft,
  } as React.CSSProperties,
  button: {
    border: `1px solid ${colors.lineStrong}`,
    padding: `${spacing[2]} ${spacing[4]}`,
    background: colors.ink,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    cursor: "pointer",
    borderRadius: borderRadius.sm,
    color: colors.textInverse,
  } as React.CSSProperties,
};

interface ConfirmationPanelProps {
  rowCount: number;
  onConfirm: () => void;
}

export function ConfirmationPanel({ rowCount, onConfirm }: ConfirmationPanelProps): React.ReactElement {
  return React.createElement(SectionAny, { title: "CONFIRM", style: { minWidth: 0 } },
    React.createElement("div", { style: S.row },
      React.createElement("div", { style: S.recordCount },
        `${rowCount} row(s)`,
      ),
      React.createElement("button", {
        style: S.button,
        onClick: onConfirm,
      },
        "Confirm Import Batch",
      ),
    ),
  );
}
