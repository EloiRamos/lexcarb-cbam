import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthGateView } from "../../../src/app/auth/AuthGate.tsx";

const noop = () => {};

function renderForState(state: "SIGNED_OUT" | "SIGNING_IN" | "SIGNED_IN" | "AUTH_ERROR" | "NO_AUTH_CONFIG"): string {
  return renderToStaticMarkup(React.createElement(AuthGateView, {
    state,
    email: "",
    password: "",
    onEmailChange: noop,
    onPasswordChange: noop,
    onSubmit: (event) => event.preventDefault(),
    onResetError: noop,
    children: React.createElement("div", { id: "app-shell" }, "APP_SHELL"),
  }));
}

describe("Auth gate shell access", () => {
  it("SIGNED_OUT blocks app shell", () => {
    const html = renderForState("SIGNED_OUT");

    expect(html).toContain("data-auth-state=\"SIGNED_OUT\"");
    expect(html).not.toContain("APP_SHELL");
  });

  it("SIGNED_IN renders app shell", () => {
    const html = renderForState("SIGNED_IN");

    expect(html).toContain("data-auth-state=\"SIGNED_IN\"");
    expect(html).toContain("APP_SHELL");
  });
});

describe("Auth gate LEXCARB Access label regression", () => {
  it("initial SIGNED_OUT renders LEXCARB Access label", () => {
    const html = renderForState("SIGNED_OUT");
    expect(html).toContain("LEXCARB Access");
  });

  it("SIGNING_IN renders LEXCARB Access label", () => {
    const html = renderForState("SIGNING_IN");
    expect(html).toContain("LEXCARB Access");
  });

  it("AUTH_ERROR renders LEXCARB Access label", () => {
    const html = renderForState("AUTH_ERROR");
    expect(html).toContain("LEXCARB Access");
  });

  it("SIGNED_IN does not render LEXCARB Access label", () => {
    const html = renderForState("SIGNED_IN");
    expect(html).not.toContain("LEXCARB Access");
  });

  it("LEXCARB Access label is uppercase exactly", () => {
    const html = renderForState("SIGNED_OUT");
    expect(html).toContain("LEXCARB Access");
    expect(html).not.toContain("Lexcarb Access");
    expect(html).not.toContain("lexcarb access");
  });
});

describe("LEXCARB Access title visibility after sign-out", () => {
  const signedOutStates: Array<{ label: string; state: "SIGNED_OUT" | "SIGNING_IN" | "AUTH_ERROR" | "NO_AUTH_CONFIG" }> = [
    { label: "initial signed-out load", state: "SIGNED_OUT" },
    { label: "sign-out transition", state: "SIGNED_OUT" },
    { label: "signing-in intermediate", state: "SIGNING_IN" },
    { label: "auth error recovery", state: "AUTH_ERROR" },
    { label: "missing auth config", state: "NO_AUTH_CONFIG" },
  ];

  for (const { label, state } of signedOutStates) {
    it(`${label}: h1 has explicit color so title is always visible`, () => {
      const html = renderForState(state);

      const h1Match = html.match(/<h1[^>]*style="([^"]*)"[^>]*>LEXCARB Access<\/h1>/);
      expect(h1Match).not.toBeNull();
      const style = h1Match![1];
      expect(style).toContain("color");
      expect(style).toContain("111827");
    });
  }

  it("title appears exactly once in SIGNED_OUT", () => {
    const html = renderForState("SIGNED_OUT");
    const count = (html.match(/LEXCARB Access/g) ?? []).length;
    expect(count).toBe(1);
  });

  it("title appears exactly once in SIGNING_IN", () => {
    const html = renderForState("SIGNING_IN");
    const count = (html.match(/LEXCARB Access/g) ?? []).length;
    expect(count).toBe(1);
  });

  it("title appears exactly once in AUTH_ERROR", () => {
    const html = renderForState("AUTH_ERROR");
    const count = (html.match(/LEXCARB Access/g) ?? []).length;
    expect(count).toBe(1);
  });

  it("title appears exactly once in NO_AUTH_CONFIG", () => {
    const html = renderForState("NO_AUTH_CONFIG");
    const count = (html.match(/LEXCARB Access/g) ?? []).length;
    expect(count).toBe(1);
  });

  it("NO_AUTH_CONFIG shows config message, not generic auth error", () => {
    const html = renderForState("NO_AUTH_CONFIG");
    expect(html).toContain("Authentication service is not configured.");
    expect(html).not.toContain("Authentication error.");
  });

  it("return-to-sign-in path renders LEXCARB Access", () => {
    const errorHtml = renderForState("AUTH_ERROR");
    expect(errorHtml).toContain("LEXCARB Access");
    expect(errorHtml).toContain("Return to sign in");

    const signedOutHtml = renderForState("SIGNED_OUT");
    expect(signedOutHtml).toContain("LEXCARB Access");
  });
});
