import React from "react";
import { colors, typography } from "../styles/tokens.js";

const S = {
  row: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "4px",
  } as React.CSSProperties,
  label: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkFaint,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.wider,
  } as React.CSSProperties,
  value: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.base,
    color: colors.ink,
    wordBreak: "break-all" as const,
  } as React.CSSProperties,
  source: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.xs,
    color: colors.inkMute,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
};

interface MetadataRowProps {
  readonly label: string;
  readonly value: string;
  readonly source?: string;
}

export function MetadataRow({ label, value, source }: MetadataRowProps): React.ReactElement {
  return React.createElement("div", { style: S.row },
    React.createElement("div", { style: S.label }, label),
    React.createElement("div", { style: S.value }, value),
    source !== undefined && React.createElement("div", { style: S.source }, `SOURCE: ${source}`),
  );
}
