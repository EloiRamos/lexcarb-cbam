import React from 'react';
import { colors, spacing, borderRadius, typography } from '../../styles/tokens.js';

interface InputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly type?: 'text' | 'number' | undefined;
}

export function Input({ value, onChange, placeholder, type = 'text' }: InputProps): React.ReactElement {
  const inputProps = type ? { type } : {};
  return React.createElement('input', {
    ...inputProps,
    value,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
    style: {
      width: '100%',
      height: '36px',
      padding: '0 12px',
      background: colors.paper,
      border: `1px solid ${colors.line}`,
      borderRadius: borderRadius.md,
      fontFamily: typography.fontFamily.mono,
      fontSize: typography.fontSize.base,
      color: colors.ink,
      letterSpacing: '0.01em',
      outline: 'none',
      boxSizing: 'border-box' as const,
      transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      appearance: 'none',
      WebkitAppearance: 'none',
      minWidth: 0,
    } as React.CSSProperties,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.style.borderColor = colors.ink;
      e.currentTarget.style.boxShadow = '0 0 0 2px var(--lc-focus-ring)';
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.style.borderColor = colors.line;
      e.currentTarget.style.boxShadow = 'none';
    },
  });
}

interface FieldProps {
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: 'text' | 'number' | undefined;
}

export function Field({ label, hint, value, onChange, type }: FieldProps): React.ReactElement {
  return React.createElement('div', {
    style: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '6px',
      minWidth: 0,
    } as React.CSSProperties,
  },
    React.createElement('label', {
        style: {
          display: 'flex',
          flexDirection: 'column' as const,
          gap: '4px',
          fontFamily: typography.fontFamily.sans,
          margin: 0,
          minWidth: 0,
        } as React.CSSProperties,
      },
      React.createElement('span', {
        style: {
          fontSize: typography.fontSize.xs,
          fontWeight: typography.fontWeight.medium,
          letterSpacing: typography.letterSpacing.widest,
          textTransform: 'uppercase' as const,
          color: colors.inkFaint,
        } as React.CSSProperties,
      }, label),
    ),
    // Input
    React.createElement(Input, type ? { value, onChange, type, placeholder: hint } : { value, onChange, placeholder: hint }),
  );
}

interface FieldGroupProps {
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}

export function FieldGroup({ children, style }: FieldGroupProps): React.ReactElement {
  return React.createElement('div', {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '16px',
      minWidth: 0,
      ...style,
    } as React.CSSProperties,
  }, children);
}

interface FieldValueProps {
  readonly label: string;
  readonly value: string | React.ReactNode;
  readonly trace?: string;
  readonly isMono?: boolean;
  readonly isLarge?: boolean;
}

export function FieldValue({ label, value, trace, isMono, isLarge }: FieldValueProps): React.ReactElement {
  return React.createElement('div', {
    style: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '8px',
      padding: '14px 16px 16px',
    } as React.CSSProperties,
  },
    // Label
    React.createElement('div', {
      style: {
        fontSize: typography.fontSize.xs,
        fontWeight: typography.fontWeight.medium,
        textTransform: 'uppercase' as const,
        letterSpacing: typography.letterSpacing.widest,
        color: colors.inkFaint,
        fontFamily: typography.fontFamily.sans,
      } as React.CSSProperties,
    }, label),
    // Value
    React.createElement('div', {
      style: {
        fontSize: isLarge ? '24px' : '17px',
        fontWeight: typography.fontWeight.bold,
        letterSpacing: isLarge ? '-0.025em' : '-0.01em',
        color: colors.ink,
        fontFamily: isMono ? typography.fontFamily.mono : typography.fontFamily.sans,
        fontFeatureSettings: '"tnum"',
        fontVariantNumeric: 'tabular-nums',
        lineHeight: typography.lineHeight.tight,
      } as React.CSSProperties,
    }, value),
    // Trace
    trace && React.createElement('div', {
      style: {
        marginTop: '6px',
        fontSize: '11px',
        color: colors.inkMute,
        fontFamily: typography.fontFamily.mono,
        lineHeight: '1.5',
      } as React.CSSProperties,
    }, trace),
  );
}
