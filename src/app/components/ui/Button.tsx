import React from 'react';
import { colors, spacing, borderRadius, typography } from '../../styles/tokens.js';

type ButtonVariant = 'primary' | 'secondary';

interface ButtonProps {
  readonly variant?: ButtonVariant;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}

const VARIANT_STYLES: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    background: colors.interactivePrimary,
    color: colors.textInverse,
    border: `1px solid ${colors.interactivePrimary}`,
  },
  secondary: {
    background: colors.bgPrimary,
    color: colors.interactivePrimary,
    border: `1px solid ${colors.interactivePrimary}`,
  },
};

export function Button({ variant = 'secondary', onClick, disabled, children, style }: ButtonProps): React.ReactElement {
  return React.createElement('button', {
    style: {
      padding: `${spacing[2] as string} ${spacing[4] as string}`,
      borderRadius: borderRadius.md,
      fontSize: typography.fontSize.sm,
      fontFamily: typography.fontFamily.sans,
      fontWeight: typography.fontWeight.medium,
      letterSpacing: typography.letterSpacing.wider,
      textTransform: 'uppercase' as const,
      cursor: disabled ? ('not-allowed' as const) : ('pointer' as const),
      opacity: disabled ? 0.6 : 1,
      appearance: 'none',
      WebkitAppearance: 'none',
      outline: 'none',
      minWidth: 0,
      ...VARIANT_STYLES[variant],
      ...style,
    } as React.CSSProperties,
    onClick: disabled ? undefined : onClick,
    disabled,
  }, children);
}
