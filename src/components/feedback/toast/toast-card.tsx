import type { ReactNode } from 'react';

import { ToneIcon, type Tone } from '../shared/tone-icon';

export type ToastTone = Tone;

const tones = ['neutral', 'success', 'warning', 'danger', 'info', 'loading'] as const;

export const toastSurface = 'rounded-xl bg-surface-raised shadow-soft-4';
export const toastTitle = 'text-body-md-semibold leading-[17px] text-text';
export const toastMessage = 'text-body-sm leading-4 text-text-muted';

/** What is inside a toast: icon, two lines, the action if it has one, and the X. */
export function ToastBody({
  tone,
  children,
  action,
  close,
}: {
  tone: ToastTone;
  children: ReactNode;
  action?: ReactNode;
  close?: ReactNode;
}) {
  return (
    <>
      <ToneIcon tone={tone} tones={tones} className="size-5" />
      <div className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] wrap-anywhere">
        {children}
      </div>
      {action}
      {close}
    </>
  );
}

export const toastRow = 'flex items-center gap-3 py-3 ps-4 pe-3.5';
