import React from "react";

const S = {
  card: { border: "1px solid #333", padding: "16px", marginBottom: "16px" } as React.CSSProperties,
};

export function RecordList(): React.ReactElement {
  return React.createElement("div", { style: S.card },
    React.createElement("h3", null, "Records")
  );
}
