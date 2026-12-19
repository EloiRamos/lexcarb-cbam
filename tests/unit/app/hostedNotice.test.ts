import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { HostedNotice } from "../../../src/app/HostedNotice.js";

it("hides the notice in a local build", () => {
  expect(renderToStaticMarkup(createElement(HostedNotice, { env: {} }))).toBe("");
});

it("shows the hosted audience, source, sign-in and service information", () => {
  const html = renderToStaticMarkup(createElement(HostedNotice, { env: {
    VITE_DEMO_EMAIL: "demo@example.test",
    VITE_DEMO_PASSWORD: "synthetic-password-for-unit-test",
    VITE_DEMO_WALKTHROUGH_URL: "https://example.test/walkthrough",
  } }));
  for (const text of ["Synthetic data", "Read-only records", "demo@example.test",
    "synthetic-password-for-unit-test", "Source code (AGPL-3.0-only)", "/tree/v0.9.0",
    "This free service may pause", "https://example.test/walkthrough"]) {
    expect(html).toContain(text);
  }
});
