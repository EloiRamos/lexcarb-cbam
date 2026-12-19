import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { EmptyState } from "../../../src/app/components/onboarding/EmptyState.tsx";
import { AuthGateView } from "../../../src/app/auth/AuthGate.tsx";
import { isWorkspaceEmpty, type WorkspaceSnapshot } from "../../../src/app/App.tsx";

const noop = () => {};

function renderOnboarding(snapshot: WorkspaceSnapshot): string {
  if (isWorkspaceEmpty(snapshot)) {
    return renderToStaticMarkup(React.createElement(EmptyState, {
      onImportJson: noop,
      onLoadDemoDataset: noop,
      isLoadingDemo: false,
      runtimeState: "IDLE",
      runtimeMessage: null,
    }));
  }

  return renderToStaticMarkup(React.createElement("div", null, "MAIN_APP"));
}

describe("onboarding empty workspace flow", () => {
  it("renders EmptyState for an empty workspace", () => {
    const html = renderOnboarding({
      edrCount: 0,
      calculationRunCount: 0,
      declarationCount: 0,
      filingOutputCount: 0,
    });

    expect(html).toContain("No data available.");
  });

  it("shows Import JSON and Load demo dataset actions", () => {
    const html = renderOnboarding({
      edrCount: 0,
      calculationRunCount: 0,
      declarationCount: 0,
      filingOutputCount: 0,
    });

    expect(html).toContain("Import JSON");
    expect(html).toContain("Load demo dataset");
    expect(html).toContain("Runtime state: IDLE");
  });

  it("wires onboarding runtime actions to demo runtime API paths", () => {
    const appSource = readFileSync(new URL("../../../src/app/App.tsx", import.meta.url), "utf-8");
    expect(appSource.includes("api.runDemoLoadAtomic()")).toBe(true);
    expect(appSource.includes("api.getDemoWorkspaceState()")).toBe(true);
    expect(appSource.includes("api.runDemoResetRuntime()")).toBe(true);
  });

  it("hides EmptyState after workspace is populated", () => {
    const html = renderOnboarding({
      edrCount: 1,
      calculationRunCount: 1,
      declarationCount: 1,
      filingOutputCount: 1,
    });

    expect(html).toContain("MAIN_APP");
    expect(html).not.toContain("No data available.");
  });
});

describe("invite-only auth gate", () => {
  it("does not show signup/register option in SIGNED_OUT state", () => {
    const html = renderToStaticMarkup(React.createElement(AuthGateView, {
      state: "SIGNED_OUT",
      email: "",
      password: "",
      onEmailChange: noop,
      onPasswordChange: noop,
      onSubmit: (event) => event.preventDefault(),
      onResetError: noop,
      children: React.createElement("div", null, "APP"),
    }));

    expect(html).not.toContain("Sign up");
    expect(html).not.toContain("Signup");
    expect(html).not.toContain("Register");
    expect(html).toContain("Access is restricted. Use credentials provided by your administrator.");
  });
});
