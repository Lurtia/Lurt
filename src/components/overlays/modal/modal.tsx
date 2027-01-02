'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Trash2, X } from 'lucide-react';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { useSheetOnPhones } from '../sheet/sheet-on-phones';
import { DialogSurface, firstFieldIn, has, textKey } from './dialog-surface';
import { EaseHeight } from './ease-height';
import { useFocusKeeper } from './focus-rescue';

/** The Figma "Type" property. */
export type ModalVariant = 'info' | 'confirm' | 'danger' | 'form';

const ModalContext = createContext<{
  type: ModalVariant;
  opener: RefObject<Element | null>;
}>({ type: 'info', opener: { current: null } });

export interface ModalProps extends BaseDialog.Root.Props {
  /**
   * The Figma "Type" property. `danger` is an alert dialog: it shows a mark and
   * a press outside does not close it. `form` puts focus in its first field.
   * @default 'info'
   */
  variant?: ModalVariant;
}

/**
 * A dialog on top of the page. Takes the props of Base UI's `Dialog.Root`, such
 * as `open`, `defaultOpen` and `onOpenChange`.
 */
export function Modal({
  variant = 'info',
  disablePointerDismissal,
  onOpenChange,
  ...props
}: ModalProps) {
  const opener = useRef<Element | null>(null);

  const change: ModalProps['onOpenChange'] = (open, details) => {
    // The second click of a double-click on the trigger lands outside the dialog
    // the first one opened.
    if (!open && details.reason === 'outside-press' && (details.event as MouseEvent).detail > 1) {
      details.cancel();
      return;
    }
    if (open) opener.current = details.trigger ?? null;
    onOpenChange?.(open, details);
  };

  return (
    <ModalContext value={{ type: variant, opener }}>
      <BaseDialog.Root
        {...props}
        onOpenChange={change}
        disablePointerDismissal={disablePointerDismissal ?? variant === 'danger'}
      />
    </ModalContext>
  );
}

/** The props of Base UI's `Dialog.Trigger`. */
export type ModalTriggerProps<Payload = unknown> = BaseDialog.Trigger.Props<Payload>;

/** Opens the modal. Pass the button as `render`. */
export const ModalTrigger = BaseDialog.Trigger;

/** The props of Base UI's `Dialog.Close`. */
export type ModalCloseProps = BaseDialog.Close.Props;

/** Closes the modal. Pass the button as `render`. */
export const ModalClose = BaseDialog.Close;

/** Besides these, takes every prop of Base UI's `Dialog.Popup`, `ref` included. */
export interface ModalContentProps extends Omit<BaseDialog.Popup.Props, 'className' | 'title'> {
  /** Merged with the dialog's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** The heading, and the accessible name of the dialog. A change of plain text cross-fades. */
  title: ReactNode;
  /** The text under the title, and the accessible description of the dialog. */
  description?: ReactNode;
  /** The glyph in the round mark of a `danger` modal; `null` leaves the mark out. @default <Trash2 /> */
  icon?: ReactNode;
  /**
   * The body, under the description. What is added to it or removed from it
   * while the dialog is open fades and makes room, as do the actions; a change
   * deeper inside one child is that child's to animate.
   */
  children?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /** Where the dialog is portalled to. @default document.body */
  container?: BaseDialog.Portal.Props['container'];
  /**
   * On a screen narrower than 40rem, a sheet from the bottom edge, as wide as
   * the screen.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
}

/** The content of the dialog, its backdrop included. */
export function ModalContent({
  className,
  title,
  description,
  icon = <Trash2 />,
  actions,
  closeLabel = 'Close',
  container,
  initialFocus,
  finalFocus,
  sheetOnPhones,
  children,
  ...props
}: ModalContentProps) {
  const { type, opener } = useContext(ModalContext);
  const sheet = useSheetOnPhones(sheetOnPhones);
  const closeRef = useRef<HTMLButtonElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const focusKeeper = useFocusKeeper();
  const hasDescription = has(description);
  const hasBody = has(children);
  const hasActions = has(actions);

  // A part on its way out is inert, which would drop its focus on <body>.
  useLayoutEffect(() => {
    const parts = [
      [hasDescription, descriptionRef],
      [hasBody, bodyRef],
      [hasActions, actionsRef],
    ] as const;
    for (const [present, part] of parts) {
      if (!present && part.current?.contains(document.activeElement)) closeRef.current?.focus();
    }
  }, [hasDescription, hasBody, hasActions]);

  const firstField = () => firstFieldIn(bodyRef.current) ?? true;

  return (
    <DialogSurface
      // An explicit `role={undefined}` would erase Base UI's own.
      {...(type === 'danger' && { role: 'alertdialog' })}
      initialFocus={initialFocus ?? (type === 'form' ? firstField : undefined)}
      {...props}
      finalFocus={finalFocus}
      container={container}
      opener={opener}
      sheet={sheet}
      className={cn('w-105', className)}
    >
      <div ref={focusKeeper} className="flex items-center">
        <Presence present={type === 'danger' && has(icon)}>
          <span
            aria-hidden
            className={cn(
              'me-3 grid size-10 shrink-0 place-items-center rounded-full bg-danger-soft text-danger',
              'motion-collapse-x [&_svg]:size-5',
              // It keeps its size while it fades, under reduced motion.
              'motion-reduce:data-starting-style:me-3 motion-reduce:data-starting-style:w-10',
              'motion-reduce:data-ending-style:me-3 motion-reduce:data-ending-style:w-10',
            )}
            style={{ '--collapse-gap': '0px' } as CSSProperties}
          >
            {icon}
          </span>
        </Presence>
        <BaseDialog.Title className="me-3 min-w-0 flex-1 text-heading-h4 leading-[normal]">
          <Crossfade resize swapKey={textKey(title)}>
            {title}
          </Crossfade>
        </BaseDialog.Title>
        <BaseDialog.Close
          ref={closeRef}
          aria-label={closeLabel}
          className={cn(
            // 18px to the eye, 32px to the pointer.
            'relative grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-control touch-target',
            'text-text-muted outline-hidden motion-state after:absolute after:-inset-[7px]',
            'hover:text-text focus-visible:shadow-focus-accent',
          )}
        >
          <X aria-hidden className="size-4.5" />
        </BaseDialog.Close>
      </div>
      {/* The 16px above each part is inside it, so it opens and closes with it.
          Each part eases by itself, or one would be measured mid-way through
          the change of another. */}
      <EaseHeight>
        <Presence present={hasDescription}>
          <div ref={descriptionRef} className="pt-4 motion-fade">
            <BaseDialog.Description className="text-body-md leading-[normal] text-text-muted">
              <Crossfade resize swapKey={textKey(description)}>
                {description}
              </Crossfade>
            </BaseDialog.Description>
          </div>
        </Presence>
      </EaseHeight>
      <EaseHeight>
        <Presence present={hasBody}>
          <div ref={bodyRef} className="relative flex flex-col gap-4 pt-4 motion-fade">
            {children}
          </div>
        </Presence>
      </EaseHeight>
      <EaseHeight>
        <Presence present={hasActions}>
          <div
            ref={actionsRef}
            className="relative flex flex-wrap justify-end gap-2 pt-4 motion-fade"
          >
            {actions}
          </div>
        </Presence>
      </EaseHeight>
    </DialogSurface>
  );
}
