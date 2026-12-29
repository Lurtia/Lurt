'use client';

import { createContext } from 'react';

import type { ButtonSize, ButtonVariant } from './button-styles';

/** What a ButtonGroup hands down: the defaults of the buttons in it. */
export interface ButtonGroupContextValue {
  variant: ButtonVariant;
  size: ButtonSize;
  disabled: boolean;
}

export const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null);

/**
 * In a group an icon button is as tall as its neighbours, also when the label of
 * one has wrapped.
 */
export const groupedIconButton: Record<ButtonSize, string> = {
  '2xs': 'h-auto min-h-6',
  xs: 'h-auto min-h-7',
  sm: 'h-auto min-h-8',
  md: 'h-auto min-h-10',
  lg: 'h-auto min-h-12',
};
