import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { Header } from "../../../src/app/components/layout/Header.tsx";
import { Sidebar } from "../../../src/app/components/layout/Sidebar.tsx";

const noop = () => {};

function renderHeader(mobileSidebarOpen: boolean): string {
  return renderToStaticMarkup(
    React.createElement(Header, {
      theme: "light",
      onToggleTheme: noop,
      wordmarkSrc: "",
      onDemoReset: noop,
      demoResetLabel: "Reset Demo",
      disableDemoReset: false,
      mobileSidebarOpen,
      onToggleMobileSidebar: noop,
      onSignOut: noop,
    }),
  );
}

function renderSidebar(mobileOpen: boolean): string {
  return renderToStaticMarkup(
    React.createElement(Sidebar, {
      theme: "light",
      markSrc: "",
      wordmarkSrc: "",
      tabs: [
        { key: "import", label: "Import" },
        { key: "edr", label: "EDR" },
      ],
      activeTab: "import",
      onTabChange: noop,
      mobileOpen,
      onCloseMobile: noop,
    }),
  );
}

const headerSource = readFileSync(new URL("../../../src/app/components/layout/Header.tsx", import.meta.url), "utf-8");
const sidebarSource = readFileSync(new URL("../../../src/app/components/layout/Sidebar.tsx", import.meta.url), "utf-8");
const appSource = readFileSync(new URL("../../../src/app/App.tsx", import.meta.url), "utf-8");

const PROHIBITED_TERMS = [
  "compliant",
  "compliance",
  "validated",
  "validation",
  "advisory",
  "recommendation",
  "scoring",
  "optimize",
];

function toPlainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("mobile shell drawer", () => {
  it("does not render drawer close button in desktop/fixed sidebar state", () => {
    const desktopHtml = renderSidebar(false);
    expect(desktopHtml).not.toContain("Close menu");
    expect(desktopHtml).not.toContain('class="lc-sidebar-close-btn"');
  });

  it("shows hamburger trigger when drawer is closed", () => {
    const html = renderHeader(false);
    expect(html).toContain("Open sidebar menu");
    expect(html).toContain('aria-expanded="false"');
  });

  it("shows close trigger state when drawer is open", () => {
    const html = renderHeader(true);
    expect(html).toContain("Close sidebar menu");
    expect(html).toContain('aria-expanded="true"');
  });

  it("applies deterministic open classes for drawer and backdrop", () => {
    const closedHtml = renderSidebar(false);
    expect(closedHtml).toContain('class="lc-sidebar-backdrop"');
    expect(closedHtml).toContain('class="lc-sidebar"');

    const openHtml = renderSidebar(true);
    expect(openHtml).toContain('class="lc-sidebar-backdrop is-open"');
    expect(openHtml).toContain('class="lc-sidebar is-open"');
  });

  it("includes a dedicated close button in the drawer", () => {
    const html = renderSidebar(true);
    expect(html).toContain("Close menu");
    expect(html).toContain('class="lc-sidebar-close-btn"');
  });

  it("does not render close button in mobile closed state and renders it when open", () => {
    const closedHtml = renderSidebar(false);
    const openHtml = renderSidebar(true);
    expect(closedHtml).not.toContain("Close menu");
    expect(openHtml).toContain("Close menu");
  });

  it("close-state render removes close button after open-state render", () => {
    const openHtml = renderSidebar(true);
    const closedHtml = renderSidebar(false);
    expect(openHtml).toContain("Close menu");
    expect(closedHtml).not.toContain("Close menu");
  });

  it("defines explicit mobile layering z-index model", () => {
    expect(sidebarSource).toContain("z-index: 110");
    expect(sidebarSource).toContain("z-index: 120");
    expect(headerSource).toContain("zIndex: 20");
  });

  it("defines mobile scroll lock boundary in app shell", () => {
    expect(appSource).toContain('document.body.style.overflow = "hidden"');
    expect(appSource).toContain('document.documentElement.style.overflow = "hidden"');
    expect(appSource).toContain("is-mobile-sidebar-open");
  });

  it("contains no prohibited advisory/compliance language", () => {
    const visibleText = toPlainText(
      `${renderHeader(false)}\n${renderHeader(true)}\n${renderSidebar(false)}\n${renderSidebar(true)}`,
    ).toLowerCase();
    for (const term of PROHIBITED_TERMS) {
      expect(visibleText, `Term must not appear: ${term}`).not.toContain(term);
    }
  });
});
