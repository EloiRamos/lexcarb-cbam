import React from "react";

const S = {
  card: { border: "1px solid #333", padding: "16px", marginBottom: "16px" } as React.CSSProperties,
  button: { border: "1px solid #333", padding: "8px 16px", background: "#eee", fontFamily: "monospace", cursor: "pointer" } as React.CSSProperties,
  row: { display: "flex", gap: "8px", flexWrap: "wrap" as const } as React.CSSProperties,
};

export function PipelineControls(): React.ReactElement {
  return React.createElement("div", { style: S.card },
    React.createElement("h3", null, "Pipeline Controls"),
    React.createElement("div", { style: S.row },
      React.createElement("button", { style: S.button }, "Run Full Pipeline")
    )
  );
}
