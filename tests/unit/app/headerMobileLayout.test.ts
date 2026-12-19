import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Header } from '../../../src/app/components/layout/Header.tsx';

const noop = () => {};

function renderHeader(overrides: Partial<{ theme: 'light' | 'dark'; demoResetLabel: string }> = {}): string {
  return renderToStaticMarkup(
    React.createElement(Header, {
      theme: overrides.theme ?? 'light',
      onToggleTheme: noop,
      wordmarkSrc: '',
      onDemoReset: noop,
      demoResetLabel: overrides.demoResetLabel ?? 'Reset Demo',
      disableDemoReset: false,
      mobileSidebarOpen: false,
      onToggleMobileSidebar: noop,
      onSignOut: noop,
    }),
  );
}

const PROHIBITED_TERMS = [
  'compliant',
  'compliance',
  'valid',
  'validate',
  'validation',
  'recommend',
  'recommendation',
  'score',
  'scoring',
  'optimize',
  'optimization',
  'advisory',
  'advice',
];

describe('Header mobile layout', () => {
  it('renders all three action buttons', () => {
    const html = renderHeader();

    expect(html).toContain('Reset Demo');
    expect(html).toContain('Sign out');
    // Theme toggle button contains Light or Dark text
    expect(html).toMatch(/>(Light|Dark)</);
  });

  it('renders mobile menu trigger in closed state', () => {
    const html = renderHeader();
    expect(html).toContain('Open sidebar menu');
    expect(html).toContain('aria-expanded="false"');
  });

  it('renders mobile menu trigger in open state', () => {
    const openHtml = renderToStaticMarkup(
      React.createElement(Header, {
        theme: 'light',
        onToggleTheme: noop,
        wordmarkSrc: '',
        onDemoReset: noop,
        demoResetLabel: 'Reset Demo',
        disableDemoReset: false,
        mobileSidebarOpen: true,
        onToggleMobileSidebar: noop,
        onSignOut: noop,
      }),
    );
    expect(openHtml).toContain('Close sidebar menu');
    expect(openHtml).toContain('aria-expanded="true"');
  });

  it('omits hardcoded entity metadata', () => {
    const html = renderHeader();
    expect(html).not.toContain('Entity:');
    expect(html).not.toContain('Acme Corporation');
  });

  it('omits hardcoded reporting periods', () => {
    const html = renderHeader();
    expect(html).not.toContain('Reporting Period:');
    expect(html).not.toContain('2025-Q4');
  });

  it('renders LEXCARB wordmark', () => {
    const html = renderHeader();
    expect(html).toContain('LEXCARB');
  });

  it('contains the responsive CSS block with mobile breakpoint', () => {
    const html = renderHeader();

    // Verify the mobile media query exists
    expect(html).toContain('@media (max-width: 767px)');
  });

  it('mobile CSS forces lc-header-left to full width', () => {
    const html = renderHeader();

    // The CSS inside the <style> tag must contain the rule that forces
    // lc-header-left to take full width on mobile
    expect(html).toContain('.lc-header-left');
    expect(html).toMatch(/\.lc-header-left\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });

  it('mobile CSS forces lc-header-right to full width', () => {
    const html = renderHeader();

    expect(html).toContain('.lc-header-right');
    expect(html).toMatch(/\.lc-header-right\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });

  it('mobile CSS hides lc-header-spacer', () => {
    const html = renderHeader();

    expect(html).toMatch(/\.lc-header-spacer\s*\{[^}]*display:\s*none/);
  });

  it('mobile action controls retain their natural width', () => {
    const html = renderHeader();

    expect(html).not.toMatch(/\.lc-header-right\s*>\s*:first-child\s*\{[^}]*flex:\s*0\s+0\s+100%/);
  });

  it('mobile CSS applies align-items flex-start', () => {
    const html = renderHeader();

    expect(html).toMatch(/\.lc-header\s*\{[^}]*align-items:\s*flex-start\s*!important/);
  });

  it('spacer element has lc-header-spacer class', () => {
    const html = renderHeader();

    expect(html).toContain('class="lc-header-spacer"');
  });

  it('header has lc-header class', () => {
    const html = renderHeader();

    expect(html).toContain('class="lc-header"');
  });

  it('action buttons have lc-header-btn class for flex-shrink:0 rule', () => {
    const html = renderHeader();

    // Count occurrences of lc-header-btn class (3 buttons)
    const matches = html.match(/class="lc-header-btn"/g);
    expect(matches).not.toBeNull();
    expect(matches!.length).toBe(3);
  });

  it('no prohibited advisory/compliance/validation language in header output', () => {
    const html = renderHeader().toLowerCase();

    for (const term of PROHIBITED_TERMS) {
      expect(html, `Header should not contain prohibited term "${term}"`).not.toContain(term);
    }
  });

  it('renders correctly in dark theme', () => {
    const html = renderHeader({ theme: 'dark' });

    expect(html).toContain('LEXCARB');
    expect(html).toContain('Reset Demo');
    expect(html).toContain('Sign out');
    expect(html).toContain('Switch to light theme');
    expect(html).not.toContain('Acme Corporation');
  });

  it('renders correctly in light theme', () => {
    const html = renderHeader({ theme: 'light' });

    expect(html).toContain('Switch to dark theme');
  });
});
