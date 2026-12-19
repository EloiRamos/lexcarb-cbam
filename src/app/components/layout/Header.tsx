import React from 'react';
import { colors, typography } from '../../styles/tokens.js';

interface HeaderProps {
  readonly theme: 'light' | 'dark';
  readonly onToggleTheme: () => void;
  readonly wordmarkSrc: string;
  readonly onDemoReset: () => void;
  readonly demoResetLabel: string;
  readonly disableDemoReset: boolean;
  readonly mobileSidebarOpen: boolean;
  readonly onToggleMobileSidebar: () => void;
  readonly onSignOut: () => void;
}

const HEADER_RESPONSIVE_CSS = `
.lc-header {
  height: 56px;
  padding: 0 24px;
}
.lc-header-left,
.lc-header-right {
  gap: 12px;
}
.lc-header-btn {
  flex-shrink: 0;
}
.lc-header-menu-btn {
  display: none;
}
.lc-header-menu-icon {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
}
.lc-header-menu-icon-bar {
  width: 12px;
  height: 1.5px;
  border-radius: 2px;
  background: currentColor;
}
@media (max-width: 1023px) {
  .lc-header {
    padding: 0 16px;
  }
  .lc-header-left,
  .lc-header-right {
    gap: 12px;
  }
}
@media (max-width: 767px) {
  .lc-header {
    min-height: 56px;
    height: auto;
    padding: 10px 14px;
    flex-wrap: wrap;
    row-gap: 8px;
    align-items: flex-start !important;
  }
  .lc-header-left {
    flex: 0 0 100%;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
  .lc-header-spacer {
    display: none;
  }
  .lc-header-right {
    flex: 0 0 100%;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
  .lc-header-menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}
`;

export function Header({
  theme,
  onToggleTheme,
  onDemoReset,
  demoResetLabel,
  disableDemoReset,
  mobileSidebarOpen,
  onToggleMobileSidebar,
  onSignOut,
}: HeaderProps): React.ReactElement {
  return React.createElement('header', {
    className: 'lc-header',
    style: {
      borderBottom: `1px solid ${colors.line}`,
      display: 'flex',
      alignItems: 'center',
      background: colors.paper,
      position: 'sticky' as const,
      top: 0,
      zIndex: 20,
      fontFamily: typography.fontFamily.sans,
    } as React.CSSProperties,
  },
    React.createElement('style', null, HEADER_RESPONSIVE_CSS),
    React.createElement('div', {
      className: 'lc-header-left',
      style: {
        display: 'flex',
        alignItems: 'center',
      } as React.CSSProperties,
    },
      React.createElement('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '11px',
        } as React.CSSProperties,
      },
        React.createElement('button', {
          type: 'button',
          className: 'lc-header-menu-btn',
          'aria-label': mobileSidebarOpen ? 'Close sidebar menu' : 'Open sidebar menu',
          'aria-expanded': mobileSidebarOpen,
          onClick: onToggleMobileSidebar,
          style: {
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            border: `1px solid ${colors.lineStrong}`,
            background: colors.paper2,
            color: colors.ink,
            padding: '0',
            cursor: 'pointer',
            appearance: 'none',
            WebkitAppearance: 'none',
            outline: 'none',
            flexShrink: 0,
            lineHeight: 1,
          } as React.CSSProperties,
        },
          mobileSidebarOpen
            ? '×'
            : React.createElement('span', { className: 'lc-header-menu-icon', 'aria-hidden': true },
              React.createElement('span', { className: 'lc-header-menu-icon-bar' }),
              React.createElement('span', { className: 'lc-header-menu-icon-bar' }),
              React.createElement('span', { className: 'lc-header-menu-icon-bar' }),
            ),
        ),
        React.createElement('span', {
          style: {
            fontSize: '13px',
            fontWeight: 600,
            color: colors.ink,
            letterSpacing: '0.13em',
            lineHeight: 1.15,
            textTransform: 'uppercase',
          } as React.CSSProperties,
        }, 'LEXCARB'),
      ),
    ),
    React.createElement('div', {
      className: 'lc-header-spacer',
      style: { flex: 1 },
    }),
    React.createElement('div', {
      className: 'lc-header-right',
      style: {
        display: 'flex',
        alignItems: 'center',
        marginLeft: '8px',
      } as React.CSSProperties,
    },
      React.createElement('button', {
        type: 'button',
        className: 'lc-header-btn',
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          height: '28px',
          padding: '0 10px',
          fontFamily: typography.fontFamily.sans,
          fontSize: '10px',
          fontWeight: typography.fontWeight.normal,
          letterSpacing: '0.04em',
          textTransform: 'uppercase' as const,
          lineHeight: 1,
          color: colors.inkSoft,
          background: colors.paper2,
          border: `1px solid ${colors.lineStrong}`,
          borderRadius: '10px',
          cursor: 'pointer',
          transition: 'background 0.12s, color 0.12s, border-color 0.12s',
          appearance: 'none',
          WebkitAppearance: 'none',
          outline: 'none',
        } as React.CSSProperties,
        onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
          e.currentTarget.style.background = colors.paper3;
          e.currentTarget.style.color = colors.ink;
          e.currentTarget.style.borderColor = colors.inkMute;
        },
        onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
          e.currentTarget.style.background = colors.paper2;
          e.currentTarget.style.color = colors.inkSoft;
          e.currentTarget.style.borderColor = colors.lineStrong;
        },
        disabled: disableDemoReset,
        onClick: onDemoReset,
      }, demoResetLabel),
      React.createElement('button', {
      type: 'button',
      className: 'lc-header-btn',
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
          gap: '6px',
        height: '28px',
        padding: '0 10px',
        fontFamily: typography.fontFamily.sans,
        fontSize: '10px',
        fontWeight: typography.fontWeight.normal,
        letterSpacing: '0.04em',
        textTransform: 'uppercase' as const,
        lineHeight: 1,
        color: colors.inkSoft,
        background: colors.paper2,
        border: `1px solid ${colors.lineStrong}`,
        borderRadius: '10px',
        cursor: 'pointer',
        transition: 'background 0.12s, color 0.12s, border-color 0.12s',
        appearance: 'none',
        WebkitAppearance: 'none',
        outline: 'none',
      } as React.CSSProperties,
      onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.background = colors.paper3;
        e.currentTarget.style.color = colors.ink;
        e.currentTarget.style.borderColor = colors.inkMute;
      },
      onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.background = colors.paper2;
        e.currentTarget.style.color = colors.inkSoft;
        e.currentTarget.style.borderColor = colors.lineStrong;
      },
      onClick: onToggleTheme,
      'aria-label': `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
    },
      React.createElement('span', {
        style: {
          width: '5px',
          height: '5px',
          borderRadius: '50%',
          background: theme === 'dark' ? colors.paper : colors.ink,
          border: `1px solid ${colors.ink}`,
          flexShrink: 0,
        } as React.CSSProperties,
      }),
      theme === 'dark' ? 'Dark' : 'Light',
    ),
    React.createElement('button', {
      type: 'button',
      className: 'lc-header-btn',
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        height: '28px',
        padding: '0 10px',
        fontFamily: typography.fontFamily.sans,
        fontSize: '10px',
        fontWeight: typography.fontWeight.normal,
        letterSpacing: '0.04em',
        textTransform: 'uppercase' as const,
        lineHeight: 1,
        color: colors.inkSoft,
        background: colors.paper2,
        border: `1px solid ${colors.lineStrong}`,
        borderRadius: '10px',
        cursor: 'pointer',
        transition: 'background 0.12s, color 0.12s, border-color 0.12s',
        appearance: 'none',
        WebkitAppearance: 'none',
        outline: 'none',
      } as React.CSSProperties,
      onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.background = colors.paper3;
        e.currentTarget.style.color = colors.ink;
        e.currentTarget.style.borderColor = colors.inkMute;
      },
      onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
        e.currentTarget.style.background = colors.paper2;
        e.currentTarget.style.color = colors.inkSoft;
        e.currentTarget.style.borderColor = colors.lineStrong;
      },
      onClick: onSignOut,
    }, 'Sign out'),
    ),
   );
}
