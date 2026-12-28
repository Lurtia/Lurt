'use client';

// What Modal and AlertDialog share: the backdrop, the popup with its motion, and
// what keeps focus and a second press from going wrong. Not exported.
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Children, useRef, type ReactNode, type RefObject } from 'react';

import { cn } from '../../../lib/cn';
import { useKeyboardInset } from '../sheet/sheet-on-phones';
import { FocusRescue } from './focus-rescue';

/** Whether there is anything to draw: `0` is content, `''` and `[false]` are not. */
export const has = (node: ReactNode) => Children.toArray(node).some((part) => part !== '');

/** Changes when plain text does, so the old line can fade out under the new one. */
export const textKey = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : 'node';

// What a dialog may put focus in, the custom controls of Base UI included.
const fields = [
  'input:not([type="hidden"], [type="button"], [type="submit"], [type="reset"], [type="image"])',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="slider"]',
  '[role="spinbutton"]',
].join();

// Skips the hidden inputs behind custom controls, which are not Tab stops.
export const firstFieldIn = (scope: HTMLElement | null) =>
  Array.from(scope?.querySelectorAll<HTMLElement>(fields) ?? []).find(
    (field) => field.tabIndex >= 0 && !field.matches(':disabled, [aria-disabled="true"]'),
  );

export interface DialogSurfaceProps extends Omit<BaseDialog.Popup.Props, 'className'> {
  className?: string;
  /** Where the dialog is portalled to. @default document.body */
  container?: BaseDialog.Portal.Props['container'];
  /** The trigger that opened it, for focus to return near. */
  opener: RefObject<Element | null>;
  /** A sheet from the bottom edge on a phone. */
  sheet?: boolean;
  /** For a popup that fits the screen whatever is in it. */
  viewportClassName?: string | undefined;
}

/** The popup, its backdrop included. Goes inside a dialog's root. */
export function DialogSurface({
  className,
  container,
  opener,
  finalFocus,
  sheet = false,
  viewportClassName,
  children,
  onClickCapture,
  onKeyDownCapture,
  onSubmitCapture,
  ...props
}: DialogSurfaceProps) {
  // True from a press made while the dialog is open until what it sets off has
  // happened: the button that submits a form may close the dialog first.
  const pressed = useRef(false);
  const press = () => {
    pressed.current = true;
    // Not a microtask, which would run before the browser submits.
    setTimeout(() => {
      pressed.current = false;
    });
  };

  const aboveKeyboard = useKeyboardInset(sheet);

  return (
    <BaseDialog.Portal container={container}>
      {/* The `starting:` classes fade it in when it is open from its first render. */}
      <BaseDialog.Backdrop className="fixed inset-0 z-modal bg-overlay motion-backdrop starting:opacity-0" />
      {/* The gutter is kept, or a scrollbar that takes room would push the
          dialog aside as its content outgrows the screen. */}
      <BaseDialog.Viewport
        ref={aboveKeyboard}
        className={cn(
          'fixed inset-0 z-modal grid grid-cols-1 items-center justify-items-center overflow-y-auto',
          'p-4 [scrollbar-gutter:stable_both-edges]',
          sheet && 'sheet-viewport',
          viewportClassName,
        )}
      >
        <BaseDialog.Popup
          {...props}
          finalFocus={finalFocus}
          // A dialog on its way out still has focus: a second Enter or click
          // must not run its action again.
          onClickCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed')) {
              event.preventDefault();
              event.stopPropagation();
            } else {
              press();
              onClickCapture?.(event);
            }
          }}
          onKeyDownCapture={(event) => {
            if (!event.currentTarget.hasAttribute('data-closed')) press();
            onKeyDownCapture?.(event);
          }}
          onSubmitCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed') && !pressed.current) {
              event.preventDefault();
              event.stopPropagation();
            } else onSubmitCapture?.(event);
          }}
          className={cn(
            'relative flex max-w-full flex-col rounded-xl bg-surface-raised p-6',
            'text-text shadow-elevation-6 outline-hidden wrap-break-word motion-dialog',
            'starting:opacity-0 starting:[transform:translateY(8px)_scale(0.96)]',
            'motion-reduce:starting:[transform:none]',
            sheet && 'sheet-dialog',
            className,
          )}
        >
          {finalFocus === false ? null : <FocusRescue opener={opener} />}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}
