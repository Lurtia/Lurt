'use client';

import { Toast } from '@base-ui/react/toast';
import { X } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../shared/crossfade';
import { dismissStyles } from '../shared/dismiss-styles';
import {
  ToastBody,
  toastMessage,
  toastRow,
  toastSurface,
  toastTitle,
  type ToastTone,
} from './toast-card';

export type ToastPosition =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/** What `add({ data })` understands. */
export interface ToastData {
  /** Shows the X. @default true */
  close?: boolean;
}

export interface ToastProviderProps extends Toast.Provider.Props {
  /** @default 'bottom-right' */
  position?: ToastPosition;
  /** For the viewport that holds the stack. */
  className?: string;
  /** @default 'Close' */
  closeLabel?: string;
}

const positions: Record<ToastPosition, string> = {
  'top-left': 'top-4 left-4 [--lurt-toast-direction:1]',
  'top-center': 'top-4 left-1/2 -translate-x-1/2 [--lurt-toast-direction:1]',
  'top-right': 'top-4 right-4 [--lurt-toast-direction:1]',
  'bottom-left': 'bottom-4 left-4',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  'bottom-right': 'right-4 bottom-4',
};

/** Base UI's `add` takes any `type`; `promise` sets 'loading', 'success' and 'error'. */
function toneOf(type: string | undefined): ToastTone {
  if (type === 'error') return 'danger';
  if (
    type === 'success' ||
    type === 'warning' ||
    type === 'danger' ||
    type === 'info' ||
    type === 'loading'
  ) {
    return type;
  }
  return 'neutral';
}

/** Changes when the text does, so the old line can fade out under the new one. */
const textKey = (node: ReactNode, updateKey = 0) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : `node:${updateKey}`;

function ToastList({ top, closeLabel }: { top: boolean; closeLabel: string }) {
  const { toasts } = Toast.useToastManager<ToastData>();

  return toasts.map((toast) => {
    const tone = toneOf(toast.type);
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        data-tone={tone}
        swipeDirection={[top ? 'up' : 'down', 'right']}
        className={cn(
          'absolute inset-x-0 cursor-default outline-hidden select-none motion-toast',
          toastSurface,
          'focus-visible:shadow-focus-accent',
          // Covers the gap to the next toast, so hovering the stack stays one hover.
          'after:absolute after:inset-x-0 after:h-3',
          top ? 'top-0 after:top-full' : 'bottom-0 after:bottom-full',
        )}
      >
        <Toast.Content className={toastRow}>
          <ToastBody
            tone={tone}
            close={
              <Presence present={toast.data?.close !== false}>
                <span
                  // 32px to aim at, 16px in the layout, as drawn.
                  className="-m-2 w-8 shrink-0 motion-collapse-x not-data-ending-style:not-data-starting-style:overflow-visible"
                  style={{ '--collapse-gap': '4px' } as CSSProperties}
                >
                  <Toast.Close
                    aria-label={closeLabel}
                    // Base UI hides it until the stack is hovered; this stack is always open.
                    aria-hidden={false}
                    className={cn(dismissStyles)}
                  >
                    <X aria-hidden />
                  </Toast.Close>
                </span>
              </Presence>
            }
          >
            {toast.title ? (
              <Toast.Title className={toastTitle}>
                <Crossfade swapKey={textKey(toast.title, toast.updateKey)}>{toast.title}</Crossfade>
              </Toast.Title>
            ) : null}
            {toast.description ? (
              <Toast.Description className={toastMessage}>
                <Crossfade swapKey={textKey(toast.description, toast.updateKey)}>
                  {toast.description}
                </Crossfade>
              </Toast.Description>
            ) : null}
          </ToastBody>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

/**
 * Holds the toasts and draws their stack, newest next to the screen edge. Add
 * toasts with `useToastManager` from inside it, or pass a `toastManager` made
 * with `createToastManager` to add them from anywhere.
 *
 *     toast.add({ type: 'success', title: 'Project created', description: 'Lurt is ready.' })
 *
 * `type` is the Figma tone: `success`, `warning`, `danger` (or `error`), `info`,
 * `loading`, and neutral when left out. `data: { close: false }` drops the X.
 */
export function ToastProvider({
  position = 'bottom-right',
  className,
  closeLabel = 'Close',
  children,
  ...props
}: ToastProviderProps) {
  return (
    <Toast.Provider {...props}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          className={cn(
            'fixed z-toast w-85 max-w-[calc(100vw-2rem)] outline-hidden',
            positions[position],
            className,
          )}
        >
          <ToastList top={position.startsWith('top')} closeLabel={closeLabel} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

export const useToastManager = Toast.useToastManager;
export const createToastManager = Toast.createToastManager;
