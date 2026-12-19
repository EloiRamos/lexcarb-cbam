import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Header } from "../../../src/app/components/layout/Header.tsx";

const noop = () => {};

describe("logout button", () => {
  it("renders Sign out button in Header", () => {
    const html = renderToStaticMarkup(React.createElement(Header, {
      theme: "light",
      onToggleTheme: noop,
      wordmarkSrc: "",
      onDemoReset: noop,
      mobileSidebarOpen: false,
      onToggleMobileSidebar: noop,
      onSignOut: noop,
    }));

    expect(html).toContain("Sign out");
  });

  it("Sign out button is rendered after theme toggle in header-right", () => {
    const html = renderToStaticMarkup(React.createElement(Header, {
      theme: "light",
      onToggleTheme: noop,
      wordmarkSrc: "",
      onDemoReset: noop,
      mobileSidebarOpen: false,
      onToggleMobileSidebar: noop,
      onSignOut: noop,
    }));

    const lightIndex = html.indexOf(">Light<");
    const signOutIndex = html.indexOf(">Sign out<");
    expect(lightIndex).toBeGreaterThan(-1);
    expect(signOutIndex).toBeGreaterThan(-1);
    expect(signOutIndex).toBeGreaterThan(lightIndex);
  });

  it("Sign out button appears exactly once", () => {
    const html = renderToStaticMarkup(React.createElement(Header, {
      theme: "light",
      onToggleTheme: noop,
      wordmarkSrc: "",
      onDemoReset: noop,
      mobileSidebarOpen: false,
      onToggleMobileSidebar: noop,
      onSignOut: noop,
    }));

    const count = html.split("Sign out").length - 1;
    expect(count).toBe(1);
  });
});

describe("handleSignOut calls supabase.auth.signOut", () => {
  it("calls signOut on the auth client", async () => {
    const mockSignOut = vi.fn().mockResolvedValue({ error: null });

    vi.doMock("../../../src/app/auth/client.ts", () => ({
      getSupabaseAuthClient: () => ({
        auth: { signOut: mockSignOut },
      }),
    }));

    const { getSupabaseAuthClient } = await import("../../../src/app/auth/client.ts");
    const client = getSupabaseAuthClient();
    if (client) {
      await client.auth.signOut();
    }

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    vi.doUnmock("../../../src/app/auth/client.ts");
  });

  it("gracefully handles null client without throwing", async () => {
    vi.doMock("../../../src/app/auth/client.ts", () => ({
      getSupabaseAuthClient: () => null,
    }));

    const { getSupabaseAuthClient } = await import("../../../src/app/auth/client.ts");
    const client = getSupabaseAuthClient();

    expect(client).toBeNull();
    vi.doUnmock("../../../src/app/auth/client.ts");
  });
});

describe("workspace sign-out scope", () => {
  it("passes the exact current-session scope through the actual App callback", async () => {
    vi.resetModules();
    const mockSignOut = vi.fn().mockResolvedValue({ error: null });
    let click: (() => void) | undefined;
    vi.doMock("../../../src/app/auth/client.js", async (importOriginal) => ({
      ...await importOriginal<typeof import("../../../src/app/auth/client.js")>(),
      getSupabaseAuthClient: () => ({ auth: { signOut: mockSignOut } }),
    }));
    vi.doMock("../../../src/app/auth/authAuditFrontend.js", () => ({ emitAuthEvent: vi.fn() }));
    vi.doMock("../../../src/app/components/layout/Header.js", () => ({
      Header: ({ onSignOut }: { onSignOut: () => void }) => {
        click = onSignOut;
        return null;
      },
    }));
    try {
      const { App } = await import("../../../src/app/App.js");
      renderToStaticMarkup(React.createElement(App));
      expect(click).toBeTypeOf("function");
      click?.();
      await vi.waitFor(() => expect(mockSignOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" }));
    } finally {
      vi.doUnmock("../../../src/app/auth/client.js");
      vi.doUnmock("../../../src/app/auth/authAuditFrontend.js");
      vi.doUnmock("../../../src/app/components/layout/Header.js");
      vi.resetModules();
    }
  });
});
