import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FilingOutputViewer } from "../../../src/app/components/FilingOutputViewer.js";

describe("Filing generation presentation", () => {
  it("omits a missing-fields count", () => {
    const html = renderToStaticMarkup(React.createElement(FilingOutputViewer));

    expect(html).not.toContain("Missing fields");
  });

  it("retains the generation action before input", () => {
    const html = renderToStaticMarkup(React.createElement(FilingOutputViewer));

    expect(html).toContain("Generate Filing Output");
  });

  it("does not include prohibited language in the filing generation surface", () => {
    const html = renderToStaticMarkup(React.createElement(FilingOutputViewer)).toLowerCase();

    expect(html).not.toContain("readiness");
    expect(html).not.toContain("compliant");
    expect(html).not.toContain("compliance");
    expect(html).not.toContain("risk");
    expect(html).not.toContain("score");
    expect(html).not.toContain("validation");
    expect(html).not.toContain("pass/fail");
  });

  it("renders the same initial markup for the same state", () => {
    const first = renderToStaticMarkup(React.createElement(FilingOutputViewer));
    const second = renderToStaticMarkup(React.createElement(FilingOutputViewer));

    expect(first).toBe(second);
  });
});
