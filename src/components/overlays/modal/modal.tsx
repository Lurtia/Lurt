'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Trash2, X } from 'lucide-react';
import { createContext, useContext, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

export type ModalType = 'info' | 'confirm' | 'danger' | 'form';

const ModalTypeContext = createContext<ModalType>('info');

export interface ModalProps extends BaseDialog.Root.Props {
  /**
   * The Figma "Type" property. `danger` is an alert dialog: it shows a mark and
   * a press outside does not close it. `form` puts focus in its first field.
   * @default 'info'
   */
  type?: ModalType;
}

export function Modal({
  type = 'info',
  disablePointerDismissal,
  onOpenChange,
  ...props
}: ModalProps) {
  const change: ModalProps['onOpenChange'] = (open, details) => {
    // The second click of a double-click on the trigger lands outside the dialog
    // the first one opened.
    if (!open && details.reason === 'outside-press' && (details.event as MouseEvent).detail > 1) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };

  return (
    <ModalTypeContext value={type}>
      <BaseDialog.Root
        {...props}
        onOpenChange={change}
        disablePointerDismissal={disablePointerDismissal ?? type === 'danger'}
      />
    </ModalTypeContext>
  );
}

/** Opens the modal. Pass the button as `render`. */
export const ModalTrigger = BaseDialog.Trigger;

/** Closes the modal. Pass the button as `render`. */
export const ModalClose = BaseDialog.Close;

export interface ModalContentProps extends Omit<BaseDialog.Popup.Props, 'className' | 'title'> {
  className?: string;
  title: ReactNode;
  description?: ReactNode;
  /** The glyph in the round mark of a `danger` modal. @default <Trash2 /> */
  icon?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /** Where the dialog is portalled to. */
  container?: BaseDialog.Portal.Props['container'];
}

export function ModalContent({
  className,
  title,
  description,
  icon = <Trash2 />,
  actions,
  closeLabel = 'Close',
  container,
  initialFocus,
  children,
  onClickCapture,
  onSubmitCapture,
  ...props
}: ModalContentProps) {
  const type = useContext(ModalTypeContext);
  const bodyRef = useRef<HTMLDivElement>(null);
  const firstField = () =>
    bodyRef.current?.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled)',
    ) ?? true;

  return (
    <BaseDialog.Portal container={container}>
      {/* The `starting:` classes fade it in when it is open from its first render. */}
      <BaseDialog.Backdrop className="fixed inset-0 z-modal bg-overlay motion-backdrop starting:opacity-0" />
      <BaseDialog.Viewport className="fixed inset-0 z-modal grid grid-cols-1 items-center justify-items-center overflow-y-auto p-4">
        <BaseDialog.Popup
          // An explicit `role={undefined}` would erase Base UI's own.
          {...(type === 'danger' && { role: 'alertdialog' })}
          initialFocus={initialFocus ?? (type === 'form' ? firstField : undefined)}
          {...props}
          // A dialog on its way out still has focus: a second Enter or click
          // must not run its action again.
          onClickCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed')) {
              event.preventDefault();
              event.stopPropagation();
            } else onClickCapture?.(event);
          }}
          onSubmitCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed')) {
              event.preventDefault();
              event.stopPropagation();
            } else onSubmitCapture?.(event);
          }}
          className={cn(
            'relative flex w-105 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6',
            'text-text shadow-elevation-6 outline-hidden wrap-break-word motion-dialog',
            'starting:opacity-0 starting:[transform:translateY(8px)_scale(0.96)]',
            'motion-reduce:starting:[transform:none]',
            className,
          )}
        >
          <div className="flex items-center gap-3">
            {type === 'danger' ? (
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger [&_svg]:size-5"
              >
                {icon}
              </span>
            ) : null}
            <BaseDialog.Title className="min-w-0 flex-1 text-heading-h4 leading-[normal]">
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              aria-label={closeLabel}
              className={cn(
                // 18px to the eye, 32px to the pointer.
                'relative grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-full',
                'text-text-muted outline-hidden motion-state after:absolute after:-inset-[7px]',
                'hover:text-text focus-visible:shadow-focus-accent',
              )}
            >
              <X aria-hidden className="size-4.5" />
            </BaseDialog.Close>
          </div>
          {description ? (
            <BaseDialog.Description className="text-body-md leading-[normal] text-text-muted">
              {description}
            </BaseDialog.Description>
          ) : null}
          {children ? (
            <div ref={bodyRef} className="flex flex-col gap-4">
              {children}
            </div>
          ) : null}
          {actions ? <div className="flex flex-wrap justify-end gap-2">{actions}</div> : null}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}
