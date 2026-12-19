import { describe, expect, it } from "vitest";
import {
  isValidAuthEventType,
  assertValidAuthEventType,
  createAuthEventRecord,
} from "../../../src/api/authAudit.js";

describe("Auth event allowlist enforcement", () => {
  const allowed = ["SIGN_IN_SUCCESS", "SIGN_OUT", "UNAUTHENTICATED_API_REQUEST", "AUTH_ERROR"] as const;

  for (const eventType of allowed) {
    it(`accepts allowed event type: ${eventType}`, () => {
      expect(isValidAuthEventType(eventType)).toBe(true);
    });
  }

  const rejected = [
    "LOGIN_FAILED",
    "SESSION_EXPIRED",
    "USER_PROFILE",
    "RBAC_CHECK",
    "RISK_SCORE",
    "",
    "sign_in_success",
    "SignInSuccess",
  ];

  for (const eventType of rejected) {
    it(`rejects unknown event type: "${eventType}"`, () => {
      expect(isValidAuthEventType(eventType)).toBe(false);
    });
  }

  it("assertValidAuthEventType throws for unknown type", () => {
    expect(() => assertValidAuthEventType("FORBIDDEN_EVENT")).toThrow("Rejected auth event type: FORBIDDEN_EVENT");
  });

  it("assertValidAuthEventType does not throw for allowed type", () => {
    expect(() => assertValidAuthEventType("SIGN_IN_SUCCESS")).not.toThrow();
  });
});

describe("Auth event record creation", () => {
  it("creates record with all fields", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      user_id: "user-123",
      source: "frontend",
      request_id: "REQ-001",
    });

    expect(record.event_type).toBe("SIGN_IN_SUCCESS");
    expect(record.user_id).toBe("user-123");
    expect(record.email_hash).toBeNull();
    expect(record.source).toBe("frontend");
    expect(record.request_id).toBe("REQ-001");
    expect(record.auth_event_id).toBeTruthy();
    expect(record.timestamp).toBeTruthy();
  });

  it("defaults user_id to null", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_OUT",
      source: "frontend",
    });
    expect(record.user_id).toBeNull();
  });

  it("defaults request_id to REQ-UNSPECIFIED", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_OUT",
      source: "frontend",
    });
    expect(record.request_id).toBe("REQ-UNSPECIFIED");
  });

  it("email_hash is always null", () => {
    for (const eventType of ["SIGN_IN_SUCCESS", "SIGN_OUT", "UNAUTHENTICATED_API_REQUEST", "AUTH_ERROR"] as const) {
      const record = createAuthEventRecord({ event_type: eventType, source: "backend" });
      expect(record.email_hash).toBeNull();
    }
  });

  it("strips query string from route", () => {
    const record = createAuthEventRecord({
      event_type: "UNAUTHENTICATED_API_REQUEST",
      route: "/api/edr?foo=bar&baz=1",
      source: "backend",
    });
    expect(record.route).toBe("/api/edr");
  });

  it("sets route to null when not provided", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_OUT",
      source: "frontend",
    });
    expect(record.route).toBeNull();
  });

  it("auth_event_id is a valid UUID format", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      source: "frontend",
    });
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    expect(record.auth_event_id).toMatch(uuidRegex);
  });

  it("timestamp is ISO-8601 format", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      source: "frontend",
    });
    expect(() => new Date(record.timestamp)).not.toThrow();
    expect(record.timestamp).toContain("T");
  });

  it("error_code defaults to null", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      source: "frontend",
    });
    expect(record.error_code).toBeNull();
  });

  it("captures error_code when provided", () => {
    const record = createAuthEventRecord({
      event_type: "AUTH_ERROR",
      source: "backend",
      error_code: "TOKEN_EXPIRED",
    });
    expect(record.error_code).toBe("TOKEN_EXPIRED");
  });

  it("captures status_code when provided", () => {
    const record = createAuthEventRecord({
      event_type: "UNAUTHENTICATED_API_REQUEST",
      source: "backend",
      status_code: 401,
    });
    expect(record.status_code).toBe(401);
  });

  it("status_code defaults to null", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      source: "frontend",
    });
    expect(record.status_code).toBeNull();
  });
});

describe("No secret material in auth event records", () => {
  it("never contains raw email, tokens, passwords, or auth headers", () => {
    const record = createAuthEventRecord({
      event_type: "SIGN_IN_SUCCESS",
      user_id: "user-123",
      source: "frontend",
    });

    const serialized = JSON.stringify(record);
    expect(serialized).not.toContain("password");
    expect(serialized).not.toContain("token");
    expect(serialized).not.toContain("Authorization");
    expect(serialized).not.toContain("@");
  });
});
