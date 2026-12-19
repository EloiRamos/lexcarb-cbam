import React from 'react';
import { colors, typography, borderRadius } from '../../styles/tokens.js';

export type Tab = 'edr' | 'calculation' | 'declaration' | 'filing' | 'audit' | 'governance' | 'export' | 'import';

interface SidebarProps {
  readonly theme: 'light' | 'dark';
  readonly markSrc: string;
  readonly wordmarkSrc: string;
  readonly tabs: readonly { key: Tab; label: string }[];
  readonly activeTab: Tab;
  readonly onTabChange: (tab: Tab) => void;
  readonly mobileOpen: boolean;
  readonly onCloseMobile: () => void;
}

const NAV_ITEMS: { key: Tab; label: string; number: string }[] = [
  { key: 'import', label: 'Import', number: '01' },
  { key: 'edr', label: 'EDR', number: '02' },
  { key: 'calculation', label: 'Calculation', number: '03' },
  { key: 'declaration', label: 'Declaration', number: '04' },
  { key: 'filing', label: 'Filing', number: '05' },
  { key: 'audit', label: 'Audit Package', number: '06' },
  { key: 'governance', label: 'Governance', number: '07' },
  { key: 'export', label: 'Export', number: '08' },
];

const SIDEBAR_RESPONSIVE_CSS = `
.lc-sidebar-backdrop {
  display: none;
}
.lc-sidebar {
  position: sticky;
  top: 0;
  width: 216px;
  min-width: 216px;
  max-width: 216px;
  height: 100vh;
}
.lc-sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 12px;
  margin-top: 6px;
}
.lc-sidebar-close-row {
  display: none;
}
@media (max-width: 1023px) {
  .lc-sidebar {
    width: 188px;
    min-width: 188px;
    max-width: 188px;
  }
}
@media (max-width: 767px) {
  .lc-sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(12, 18, 28, 0.35);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.16s ease, visibility 0.16s ease;
    z-index: 110;
  }
  .lc-sidebar-backdrop.is-open {
    opacity: 1;
    visibility: visible;
  }
  .lc-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    width: min(82vw, 296px);
    min-width: min(82vw, 296px);
    max-width: min(82vw, 296px);
    height: 100vh;
    transform: translateX(-102%);
    transition: transform 0.18s ease;
    z-index: 120;
  }
  .lc-sidebar.is-open {
    transform: translateX(0);
  }
  .lc-sidebar-close-row {
    display: flex;
    justify-content: flex-end;
    padding: 10px 12px 0;
  }
  .lc-sidebar-close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid var(--lc-line-strong);
    background: var(--lc-paper-2);
    color: var(--lc-ink);
    cursor: pointer;
    padding: 0;
    line-height: 1;
    appearance: none;
    -webkit-appearance: none;
    outline: none;
  }
  .lc-sidebar-nav {
    display: flex;
    flex-direction: column;
    overflow-x: hidden;
    overflow-y: auto;
    gap: 6px;
    padding: 10px 12px;
    margin-top: 0;
  }
  .lc-sidebar-nav button {
    min-width: 0;
  }
}
`;

export function Sidebar({ theme, markSrc, wordmarkSrc, activeTab, onTabChange, mobileOpen, onCloseMobile }: SidebarProps): React.ReactElement {
  return React.createElement(React.Fragment, null,
    React.createElement('button', {
      type: 'button',
      'aria-label': 'Close sidebar',
      className: `lc-sidebar-backdrop${mobileOpen ? ' is-open' : ''}`,
      onClick: onCloseMobile,
      style: {
        border: 'none',
        padding: 0,
        margin: 0,
        cursor: 'pointer',
      } as React.CSSProperties,
    }),
    React.createElement('nav', {
    className: `lc-sidebar${mobileOpen ? ' is-open' : ''}`,
    'aria-hidden': !mobileOpen,
    style: {
      background: colors.paper,
      borderRight: `1px solid ${colors.line}`,
      display: 'flex',
      flexDirection: 'column' as const,
      zIndex: mobileOpen ? 120 : 10,
      fontFamily: typography.fontFamily.sans,
      boxShadow: 'var(--lc-sidebar-shadow)',
      flexShrink: 0,
    } as React.CSSProperties,
  },
    React.createElement('style', null, SIDEBAR_RESPONSIVE_CSS),
    mobileOpen && React.createElement('div', {
      className: 'lc-sidebar-close-row',
    },
      React.createElement('button', {
        type: 'button',
        className: 'lc-sidebar-close-btn',
        'aria-label': 'Close menu',
        onClick: onCloseMobile,
        style: {
          border: `1px solid ${colors.lineStrong}`,
          background: colors.paper2,
          color: colors.ink,
        } as React.CSSProperties,
      }, '\u00d7'),
    ),
    React.createElement('div', {
      className: 'lc-sidebar-brand',
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '7px',
        padding: '20px 18px 14px',
        borderBottom: `1px solid ${colors.line}`,
      } as React.CSSProperties,
    },
        React.createElement('span', {
          style: {
            fontSize: '23px',
            fontWeight: 700,
            color: colors.ink,
            letterSpacing: '0',
            lineHeight: 1,
          } as React.CSSProperties,
        }, 'LC'),
        React.createElement('span', {
          style: {
            marginTop: '1px',
            fontSize: '13px',
            fontWeight: 600,
            color: colors.ink,
            letterSpacing: '0.13em',
            lineHeight: 1.2,
            textTransform: 'uppercase',
          } as React.CSSProperties,
        }, 'LEXCARB'),
        React.createElement('div', {
          style: {
            marginTop: '4px',
            display: 'flex',
            flexDirection: 'column',
            gap: '0',
          } as React.CSSProperties,
        },
          React.createElement('span', {
            style: {
              fontSize: '11px',
              fontWeight: 500,
              color: colors.inkSoft,
              letterSpacing: '0.09em',
              lineHeight: 1.28,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              WebkitFontSmoothing: 'antialiased',
              textRendering: 'optimizeLegibility',
            } as React.CSSProperties,
          }, 'CBAM REPORTING'),
          React.createElement('span', {
            style: {
              marginTop: '1px',
              fontSize: '11px',
              fontWeight: 500,
              color: colors.inkSoft,
              letterSpacing: '0.09em',
              lineHeight: 1.28,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              WebkitFontSmoothing: 'antialiased',
              textRendering: 'optimizeLegibility',
            } as React.CSSProperties,
          }, 'INFRASTRUCTURE'),
        ),
    ),
    // Navigation
    React.createElement('div', {
      className: 'lc-sidebar-nav',
      style: {
        flex: 1,
      } as React.CSSProperties,
    },
      ...NAV_ITEMS.map(item => {
        const isActive = item.key === activeTab;
        return React.createElement('button', {
          key: item.key,
          onClick: () => {
            onTabChange(item.key);
            onCloseMobile();
          },
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '10px 12px',
              border: isActive ? `1px solid ${colors.lineStrong}` : `1px solid ${colors.line}`,
              borderRadius: borderRadius.md,
              background: isActive ? colors.paper2 : colors.paper,
              cursor: 'pointer' as const,
              textAlign: 'left' as const,
              fontFamily: typography.fontFamily.sans,
              fontSize: '12px',
              fontWeight: typography.fontWeight.normal,
              color: isActive ? colors.ink : colors.inkSoft,
              transition: 'background 0.12s, color 0.12s, border-color 0.12s',
              boxShadow: isActive ? `inset 2px 0 0 ${colors.inkDeep}` : 'none',
              appearance: 'none',
              WebkitAppearance: 'none',
              outline: 'none',
            } as React.CSSProperties,
          },
          React.createElement('span', null, item.label),
          React.createElement('span', {
            style: {
              fontFamily: typography.fontFamily.mono,
              fontSize: '9px',
              color: colors.inkFaint,
              fontWeight: 400,
            } as React.CSSProperties,
          }, item.number),
        );
      }),
    ),
    // Footnote
    React.createElement('div', {
      className: 'lc-sidebar-foot',
      style: {
        marginTop: 'auto',
        padding: '14px 18px 16px',
        fontSize: '10px',
        color: colors.inkMute,
        borderTop: `1px solid ${colors.line}`,
        letterSpacing: '0.06em',
        textTransform: 'uppercase' as const,
        lineHeight: '1.6',
        fontFamily: typography.fontFamily.sans,
      } as React.CSSProperties,
    },
      React.createElement('span', {
        style: { color: colors.inkMute },
      }, 'Append-only ledger'),
    ),
  ));
}
