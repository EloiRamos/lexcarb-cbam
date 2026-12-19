import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LIMIT_MS = 3_000;

describe("interface sign-out records its audit event first", () => {
  const steps: string[] = [];
  const signOut = vi.fn(async () => {
    steps.push("sign-out");
    return { error: null };
  });
  const getToken = vi.fn<() => Promise<string | null>>();
  const post = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  let warn: ReturnType<typeof vi.spyOn>;
  let click: () => void;

  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    steps.length = 0;
    signOut.mockClear();
    getToken.mockReset().mockResolvedValue("header.payload.signature");
    post.mockReset().mockImplementation(async () => {
      steps.push("audit");
      return new Response(null, { status: 202 });
    });
    vi.stubGlobal("fetch", post);
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.doMock("../../../src/app/auth/client.js", () => ({
      getSupabaseAuthClient: () => ({ auth: { signOut } }),
      getAccessTokenForApi: getToken,
      handleUnauthenticatedApiError: vi.fn(),
    }));
    vi.doMock("../../../src/app/components/layout/Header.js", () => ({
      Header: ({ onSignOut }: { onSignOut: () => void }) => {
        click = onSignOut;
        return null;
      },
    }));
    const { App } = await import("../../../src/app/App.js");
    renderToStaticMarkup(React.createElement(App));
  });

  afterEach(() => {
    vi.doUnmock("../../../src/app/auth/client.js");
    vi.doUnmock("../../../src/app/components/layout/Header.js");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.resetModules();
  });

  const settle = () => vi.advanceTimersByTimeAsync(0);
  const hang = (signal: AbortSignal | null | undefined) => new Promise<Response>((_, reject) => {
    signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
  });

  it("posts one event, then revokes only the current session", async () => {
    click();
    await settle();
    expect(steps).toEqual(["audit", "sign-out"]);
    expect(JSON.parse(String(post.mock.calls[0]?.[1].body))).toMatchObject({ event_type: "SIGN_OUT", source: "frontend" });
    expect(signOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
    expect(warn).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["refused", async () => new Response(null, { status: 401 })],
    ["failed", async () => { throw new TypeError("network"); }],
  ])("signs out and reports a %s event", async (outcome, response) => {
    post.mockImplementation(response);
    click();
    await settle();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls).toEqual([["Auth audit event not confirmed: " + outcome]]);
  });

  it("waits for a delayed event inside the limit", async () => {
    post.mockImplementation(() => new Promise(resolve => {
      setTimeout(() => resolve(new Response(null, { status: 202 })), LIMIT_MS - 1);
    }));
    click();
    await vi.advanceTimersByTimeAsync(LIMIT_MS - 2);
    expect(signOut).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("aborts a stalled event at the limit and still signs out", async () => {
    post.mockImplementation((_url, init) => hang(init.signal));
    click();
    await vi.advanceTimersByTimeAsync(LIMIT_MS - 1);
    expect(signOut).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0]?.[1].signal?.aborted).toBe(true);
    expect(warn.mock.calls).toEqual([["Auth audit event not confirmed: timed_out"]]);
  });

  it("signs out when the token lookup stalls and never posts late", async () => {
    let release: (token: string) => void = () => {};
    getToken.mockImplementation(() => new Promise(resolve => { release = resolve; }));
    click();
    await vi.advanceTimersByTimeAsync(LIMIT_MS);
    expect(signOut).toHaveBeenCalledTimes(1);
    release("header.payload.signature");
    await settle();
    expect(post).not.toHaveBeenCalled();
  });

  it("ignores repeated clicks while signing out, then accepts a later one", async () => {
    click();
    click();
    await settle();
    expect(steps).toEqual(["audit", "sign-out"]);
    click();
    await settle();
    expect(steps).toEqual(["audit", "sign-out", "audit", "sign-out"]);
  });

  it("allows another attempt after the sign-out request itself fails", async () => {
    signOut.mockRejectedValueOnce(new Error("offline"));
    click();
    await settle();
    click();
    await settle();
    expect(signOut).toHaveBeenCalledTimes(2);
  });
});
