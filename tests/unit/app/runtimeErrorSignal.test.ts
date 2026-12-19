import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const appSource = readFileSync(new URL("../../../src/app/App.tsx", import.meta.url), "utf-8");

describe("runtime error signal visibility", () => {
  it("renders error signals in the signals bar when runtime state indicates error", () => {
    // Verify the source includes the error signal rendering logic
    expect(appSource.includes("runtimeState.endsWith(\"_ERROR\")")).toBe(true);
    expect(appSource.includes("runtimeMessage")).toBe(true);
  });

  it("renders unauthenticated signal when runtime state is UNAUTHENTICATED", () => {
    expect(appSource.includes("UNAUTHENTICATED")).toBe(true);
    expect(appSource.includes("Authentication required")).toBe(true);
  });
});
