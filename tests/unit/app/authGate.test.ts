import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AuthGateView, resolveAuthGateStartupState } from "../../../src/app/auth/AuthGate.tsx";

const noop = () => {};

type SignedOutAuthState = "SIGNED_OUT" | "SIGNING_IN" | "SIGNED_IN" | "AUTH_ERROR" | "NO_AUTH_CONFIG";

function renderForState(state: SignedOutAuthState): string {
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

describe("AuthGate NO_AUTH_CONFIG state", () => {
  it("renders deterministic config error, not generic auth error", () => {
    const html = renderForState("NO_AUTH_CONFIG");

    expect(html).toContain("data-auth-state=\"NO_AUTH_CONFIG\"");
    expect(html).toContain("Authentication service is not configured.");
    expect(html).not.toContain("Authentication error.");
    expect(html).not.toContain("APP_SHELL");
  });

  it("does not render sign-in form", () => {
    const html = renderForState("NO_AUTH_CONFIG");

    expect(html).not.toContain("Sign in");
    expect(html).not.toContain("Return to sign in");
  });

  it("renders LEXCARB Access title", () => {
    const html = renderForState("NO_AUTH_CONFIG");

    expect(html).toContain("LEXCARB Access");
  });
});

describe("AuthGate session initialization path", () => {
  const authGateSource = readFileSync(new URL("../../../src/app/auth/AuthGate.tsx", import.meta.url), "utf-8");

  it("returns SIGNED_OUT for startup with no session and no error", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: null,
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(false);
  });

  it("returns SIGNED_OUT and clear-session flag for expired session style error", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthApiError", message: "Invalid Refresh Token: Refresh Token Not Found" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns SIGNED_OUT for stale session with expired JWT message", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthApiError", message: "JWT expired" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns SIGNED_OUT for session with expired token message", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthApiError", message: "Token has expired at timestamp" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns SIGNED_OUT for session missing error name", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthSessionMissingError", message: "" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns SIGNED_OUT for refresh token already used", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthApiError", code: "refresh_token_already_used", message: "Refresh token already used" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns SIGNED_OUT for session not found error code", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthApiError", code: "session_not_found", message: "Session not found" },
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_OUT");
    expect(resolution.shouldClearSession).toBe(true);
  });

  it("returns AUTH_ERROR for thrown getSession exception", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: null,
      thrownError: new Error("network down"),
    });

    expect(resolution.state).toBe("AUTH_ERROR");
    expect(resolution.errorCode).toBe("SESSION_LOAD_EXCEPTION");
  });

  it("returns AUTH_ERROR for unrecoverable session error", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: null,
      sessionError: { name: "AuthUnknownError", message: "something unexpected happened" },
      thrownError: null,
    });

    expect(resolution.state).toBe("AUTH_ERROR");
    expect(resolution.errorCode).toBe("SESSION_LOAD_ERROR");
  });

  it("returns SIGNED_IN when valid session token exists", () => {
    const resolution = resolveAuthGateStartupState({
      sessionAccessToken: "token-1",
      sessionError: null,
      thrownError: null,
    });

    expect(resolution.state).toBe("SIGNED_IN");
    expect(resolution.shouldClearSession).toBe(false);
  });

  it("reset button path clears auth session state and returns sign-in flow", () => {
    expect(authGateSource).toContain("void clearAuthSessionState();");
    expect(authGateSource).toContain("setState(\"SIGNED_OUT\")");
  });

  it("NO_AUTH_CONFIG is used when auth client is null", () => {
    expect(authGateSource).toContain("setState(\"NO_AUTH_CONFIG\")");
  });

  it("AUTH_ERROR is not used for missing auth client in useEffect", () => {
    const noAuthConfigUsages = (authGateSource.match(/setState\("NO_AUTH_CONFIG"\)/g) ?? []).length;
    expect(noAuthConfigUsages).toBeGreaterThanOrEqual(1);

    // The useEffect's !client guard must use NO_AUTH_CONFIG, not AUTH_ERROR.
    // Extract only the useEffect callback body (between useEffect and its closing }, [client]).
    const useEffectMatch = authGateSource.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[client\]\)/);
    expect(useEffectMatch).not.toBeNull();
    const effectBody = useEffectMatch![0];
    const noClientBlock = effectBody.match(/if \(!client\) \{[\s\S]*?return \(\) =>/);
    expect(noClientBlock).not.toBeNull();
    expect(noClientBlock![0]).toContain("setState(\"NO_AUTH_CONFIG\")");
    expect(noClientBlock![0]).not.toContain("setState(\"AUTH_ERROR\")");
  });
});
