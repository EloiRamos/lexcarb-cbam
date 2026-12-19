import React, { useEffect, useState } from "react";
import { clearAuthSessionState, getSupabaseAuthClient } from "./client.js";
import { emitAuthEvent } from "./authAuditFrontend.js";

export type AuthState = "SIGNED_OUT" | "SIGNING_IN" | "SIGNED_IN" | "AUTH_ERROR" | "NO_AUTH_CONFIG";

interface AuthGateProps {
  readonly children: React.ReactElement;
}

interface AuthGateViewProps {
  readonly state: AuthState;
  readonly email: string;
  readonly password: string;
  readonly onEmailChange: (next: string) => void;
  readonly onPasswordChange: (next: string) => void;
  readonly onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  readonly onResetError: () => void;
  readonly children: React.ReactElement;
}

interface SessionResolutionInput {
  readonly sessionAccessToken: string | null;
  readonly sessionError: unknown;
  readonly thrownError: unknown;
}

interface SessionResolution {
  readonly state: AuthState;
  readonly errorCode?: string;
  readonly shouldClearSession: boolean;
}

const panelStyle: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
  background: "#f3f4f6",
};

const cardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: "420px",
  background: "#ffffff",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  padding: "20px",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
  gap: "14px",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  border: "1px solid #9ca3af",
  borderRadius: "6px",
  padding: "10px",
  boxSizing: "border-box",
  fontSize: "14px",
};

const buttonStyle: React.CSSProperties = {
  border: "1px solid #1f2937",
  borderRadius: "6px",
  padding: "10px 14px",
  background: "#1f2937",
  color: "#ffffff",
  cursor: "pointer",
  fontSize: "13px",
  fontWeight: 600,
};

export function AuthGateView(props: AuthGateViewProps): React.ReactElement {
  if (props.state === "SIGNED_IN") {
    return React.createElement("div", { "data-auth-state": "SIGNED_IN" }, props.children);
  }

  if (props.state === "SIGNING_IN") {
    return React.createElement("section", { "data-auth-state": "SIGNING_IN", style: panelStyle },
      React.createElement("div", { style: cardStyle },
        React.createElement("h1", { style: { margin: 0, fontSize: "16px", color: "#111827" } }, "LEXCARB Access"),
        React.createElement("p", { style: { margin: 0, fontSize: "13px", color: "#374151" } }, "Signing in."),
      ),
    );
  }

  if (props.state === "NO_AUTH_CONFIG") {
    return React.createElement("section", { "data-auth-state": "NO_AUTH_CONFIG", style: panelStyle },
      React.createElement("div", { style: cardStyle },
        React.createElement("h1", { style: { margin: 0, fontSize: "16px", color: "#111827" } }, "LEXCARB Access"),
        React.createElement("p", { style: { margin: 0, fontSize: "13px", color: "#374151" } }, "Authentication service is not configured."),
      ),
    );
  }

  if (props.state === "AUTH_ERROR") {
    return React.createElement("section", { "data-auth-state": "AUTH_ERROR", style: panelStyle },
      React.createElement("div", { style: cardStyle },
        React.createElement("h1", { style: { margin: 0, fontSize: "16px", color: "#111827" } }, "LEXCARB Access"),
        React.createElement("p", { style: { margin: 0, fontSize: "13px", color: "#374151" } }, "Authentication error."),
        React.createElement("button", {
          type: "button",
          style: buttonStyle,
          onClick: props.onResetError,
        }, "Return to sign in"),
      ),
    );
  }

  return React.createElement("section", { "data-auth-state": "SIGNED_OUT", style: panelStyle },
    React.createElement("div", { style: cardStyle },
      React.createElement("h1", { style: { margin: 0, fontSize: "16px", color: "#111827" } }, "LEXCARB Access"),
      React.createElement("p", { style: { margin: 0, fontSize: "13px", color: "#374151" } }, "Sign in to continue."),
      React.createElement("p", { style: { margin: 0, fontSize: "12px", color: "#4b5563", lineHeight: 1.45 } }, "Access is restricted. Use credentials provided by your administrator."),
      React.createElement("form", {
        onSubmit: props.onSubmit,
        style: { display: "flex", flexDirection: "column", gap: "10px" },
      },
        React.createElement("label", {
          style: { display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", color: "#111827" },
        },
          React.createElement("span", null, "Email"),
          React.createElement("input", {
            type: "email",
            value: props.email,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => props.onEmailChange(event.target.value),
            style: inputStyle,
            autoComplete: "email",
            required: true,
          }),
        ),
        React.createElement("label", {
          style: { display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", color: "#111827" },
        },
          React.createElement("span", null, "Password"),
          React.createElement("input", {
            type: "password",
            value: props.password,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => props.onPasswordChange(event.target.value),
            style: inputStyle,
            autoComplete: "current-password",
            required: true,
          }),
        ),
        React.createElement("button", {
          type: "submit",
          style: buttonStyle,
        }, "Sign in"),
      ),
    ),
  );
}

export function resolveAuthGateStartupState(input: SessionResolutionInput): SessionResolution {
  if (input.thrownError) {
    return { state: "AUTH_ERROR", errorCode: "SESSION_LOAD_EXCEPTION", shouldClearSession: false };
  }

  if (input.sessionAccessToken) {
    return { state: "SIGNED_IN", shouldClearSession: false };
  }

  if (!input.sessionError) {
    return { state: "SIGNED_OUT", shouldClearSession: false };
  }

  if (isRecoverableSessionError(input.sessionError)) {
    return { state: "SIGNED_OUT", shouldClearSession: true };
  }

  return { state: "AUTH_ERROR", errorCode: "SESSION_LOAD_ERROR", shouldClearSession: false };
}

function isRecoverableSessionError(error: unknown): boolean {
  const lowerName = readErrorField(error, "name");
  const lowerCode = readErrorField(error, "code");
  const lowerMessage = readErrorField(error, "message");

  if (lowerName === "authsessionmissingerror") {
    return true;
  }

  const recoverableCodes = new Set([
    "refresh_token_not_found",
    "refresh_token_already_used",
    "session_not_found",
    "bad_jwt",
    "invalid_jwt",
  ]);
  if (lowerCode && recoverableCodes.has(lowerCode)) {
    return true;
  }

  const recoverableMessageFragments = [
    "auth session missing",
    "refresh token not found",
    "invalid refresh token",
    "refresh token already used",
    "jwt expired",
    "token has expired",
    "session from session_id claim in jwt does not exist",
  ];
  if (lowerMessage && recoverableMessageFragments.some((fragment) => lowerMessage.includes(fragment))) {
    return true;
  }

  return false;
}

function readErrorField(error: unknown, key: "name" | "message" | "code"): string | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const value = (error as Record<string, unknown>)[key];
  if (typeof value !== "string") {
    return null;
  }

  return value.trim().toLowerCase();
}

export function AuthGate(props: AuthGateProps): React.ReactElement {
  const [state, setState] = useState<AuthState>("SIGNING_IN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const client = getSupabaseAuthClient();

  useEffect(() => {
    let active = true;

    if (!client) {
      setState("NO_AUTH_CONFIG");
      void emitAuthEvent({ event_type: "AUTH_ERROR", source: "frontend", error_code: "NO_AUTH_CLIENT" });
      return () => {
        active = false;
      };
    }

    const loadSession = async (): Promise<void> => {
      let sessionAccessToken: string | null = null;
      let sessionUserId: string | null = null;
      let sessionError: unknown = null;
      let thrownError: unknown = null;

      try {
        const { data, error } = await client.auth.getSession();
        sessionAccessToken = data.session?.access_token ?? null;
        sessionUserId = data.session?.user?.id ?? null;
        sessionError = error;
      } catch (error) {
        thrownError = error;
      }

      if (!active) {
        return;
      }

      const resolution = resolveAuthGateStartupState({ sessionAccessToken, sessionError, thrownError });

      if (resolution.shouldClearSession) {
        await clearAuthSessionState();
      }

      if (!active) {
        return;
      }

      if (resolution.state === "SIGNED_IN") {
        setState("SIGNED_IN");
        void emitAuthEvent({ event_type: "SIGN_IN_SUCCESS", source: "frontend", user_id: sessionUserId });
      } else {
        setState(resolution.state);
        if (resolution.state === "AUTH_ERROR") {
          void emitAuthEvent({ event_type: "AUTH_ERROR", source: "frontend", error_code: resolution.errorCode ?? "SESSION_LOAD_ERROR" });
        }
      }
    };

    void loadSession();

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) {
        return;
      }
      if (session?.access_token) {
        setState("SIGNED_IN");
        void emitAuthEvent({ event_type: "SIGN_IN_SUCCESS", source: "frontend", user_id: session.user?.id ?? null });
      } else {
        setState("SIGNED_OUT");
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!client) {
      setState("AUTH_ERROR");
      void emitAuthEvent({ event_type: "AUTH_ERROR", source: "frontend", error_code: "NO_AUTH_CLIENT" });
      return;
    }

    setState("SIGNING_IN");
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      setState("AUTH_ERROR");
      void emitAuthEvent({ event_type: "AUTH_ERROR", source: "frontend", error_code: "SIGN_IN_ERROR" });
      return;
    }

    const { data } = await client.auth.getSession();
    if (data.session?.access_token) {
      setState("SIGNED_IN");
      void emitAuthEvent({ event_type: "SIGN_IN_SUCCESS", source: "frontend", user_id: data.session.user?.id ?? null });
    } else {
      setState("SIGNED_OUT");
    }
  };

  return React.createElement(AuthGateView, {
    state,
    email,
    password,
    onEmailChange: setEmail,
    onPasswordChange: setPassword,
    onSubmit: handleSubmit,
    onResetError: () => {
      void clearAuthSessionState();
      setState("SIGNED_OUT");
    },
    children: props.children,
  });
}
