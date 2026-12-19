import React from 'react';
import { colors, spacing, borderRadius, shadows, typography } from '../../styles/tokens.js';

interface CardProps {
  readonly title?: string;
  readonly children?: React.ReactNode;
  readonly style?: React.CSSProperties;
}

export function Card({ title, children, style }: CardProps): React.ReactElement {
  return React.createElement('div', {
    style: {
      background: colors.card,
      border: `1px solid ${colors.line}`,
      borderRadius: borderRadius.lg,
      overflow: 'hidden',
      boxShadow: shadows.md,
      minWidth: 0,
      width: '100%',
      boxSizing: 'border-box',
      ...style,
    } as React.CSSProperties,
  },
    title && React.createElement('div', {
      style: {
        padding: '12px 18px',
        borderBottom: `1px solid ${colors.line}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: colors.paper2,
        gap: spacing[3],
        minWidth: 0,
      } as React.CSSProperties,
    },
      React.createElement('div', {
        style: {
          fontSize: '11px',
          textTransform: 'uppercase' as const,
          letterSpacing: typography.letterSpacing.wider,
          color: colors.inkDeep,
          fontWeight: typography.fontWeight.semibold,
          fontFamily: typography.fontFamily.sans,
        } as React.CSSProperties,
      }, title),
    ),
    React.createElement('div', {
      style: {
        padding: '18px',
        minWidth: 0,
        boxSizing: 'border-box',
      } as React.CSSProperties,
    }, children),
  );
}

interface SectionProps {
  readonly title: string;
  readonly children?: React.ReactNode;
  readonly aux?: string;
  readonly style?: React.CSSProperties;
}

export function Section({ title, children, aux, style }: SectionProps): React.ReactElement {
  return React.createElement('div', {
      style: {
        background: colors.card,
        border: `1px solid ${colors.line}`,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        marginBottom: '16px',
        boxShadow: shadows.sm,
        minWidth: 0,
        width: '100%',
        boxSizing: 'border-box',
        ...style,
      } as React.CSSProperties,
    },
    React.createElement('div', {
      style: {
        padding: '12px 18px',
        borderBottom: `1px solid ${colors.line}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: colors.paper2,
        gap: spacing[3],
        minWidth: 0,
      } as React.CSSProperties,
    },
      React.createElement('div', {
        style: {
          fontSize: '11px',
          textTransform: 'uppercase' as const,
          letterSpacing: typography.letterSpacing.wider,
          color: colors.inkDeep,
          fontWeight: typography.fontWeight.semibold,
        } as React.CSSProperties,
      }, title),
      aux && React.createElement('div', {
        style: {
          fontSize: '11px',
          color: colors.inkMute,
          fontFamily: typography.fontFamily.mono,
          fontWeight: 400,
        } as React.CSSProperties,
      }, aux),
    ),
    React.createElement('div', {
      style: {
        padding: '18px',
        minWidth: 0,
        boxSizing: 'border-box',
      } as React.CSSProperties,
    }, children),
  );
}

interface EmptyStateProps {
  readonly label?: string;
  readonly text?: string;
  readonly prompt?: string;
  readonly style?: React.CSSProperties;
}

export function EmptyStatePanel({
  label = 'SYSTEM STATE',
  text = 'No records available',
  prompt = 'INPUT REQUIRED →',
  style,
}: EmptyStateProps): React.ReactElement {
  return React.createElement('div', {
      style: {
        minHeight: '140px',
        display: 'grid',
        alignContent: 'center',
        gap: '12px',
        padding: '20px',
        background: colors.paper2,
        border: `1px solid ${colors.line}`,
        borderRadius: borderRadius.md,
        minWidth: 0,
        ...style,
      } as React.CSSProperties,
    },
    React.createElement('div', {
      style: {
        fontSize: '10px',
        fontWeight: typography.fontWeight.semibold,
        letterSpacing: typography.letterSpacing.widest,
        textTransform: 'uppercase' as const,
        color: colors.inkMute,
      } as React.CSSProperties,
    }, label),
    React.createElement('div', {
      style: {
        fontSize: typography.fontSize.base,
        fontFamily: typography.fontFamily.sans,
        color: colors.ink,
        fontWeight: typography.fontWeight.medium,
        letterSpacing: typography.letterSpacing.tight,
      } as React.CSSProperties,
    }, text),
    React.createElement('div', {
      style: {
        fontSize: typography.fontSize.xs,
        fontFamily: typography.fontFamily.mono,
        letterSpacing: typography.letterSpacing.wider,
        color: colors.inkFaint,
        textTransform: 'uppercase' as const,
      } as React.CSSProperties,
    }, prompt),
  );
}
