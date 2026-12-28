'use client';

import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { CircleHelp, Trash2, TriangleAlert } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Button, type ButtonProps } from '../../forms/button';
import { ButtonGroupContext } from '../../forms/button/button-group-context';
import { IconSwap } from '../../forms/button/icon-swap';
import { forms, type SentForm } from '../../forms/field/in-field';
import { DialogSurface, firstFieldIn, has, textKey } from '../modal/dialog-surface';
import { EaseHeight } from '../modal/ease-height';
import { useFocusKeeper } from '../modal/focus-rescue';

/** The Figma "Tone" property. */
export type AlertDialogTone = 'neutral' | 'warning' | 'danger';
/** The Figma "Layout" property. */
export type AlertDialogLayout = 'default' | 'centered';

const marks = {
  neutral: { icon: <CircleHelp />, className: 'bg-accent-soft text-accent' },
  warning: { icon: <TriangleAlert />, className: 'bg-warning-soft text-warning' },
  danger: { icon: <Trash2 />, className: 'bg-danger-soft text-danger' },
};

interface State {
  open: boolean;
  /** The promise `onConfirm` returned has not settled. */
  working: boolean;
  /** The same from the moment it is returned, before anything is drawn. */
  running: RefObject<boolean>;
  /** The `pending` of the content, for the Escape key. */
  pending: RefObject<boolean>;
  opener: RefObject<Element | null>;
  /**
   * Stays pending until `result` settles, and closes if it succeeds. Where a
   * `Form` was to be sent, `answered` says whether it was, with nothing marked
   * wrong since: if not, the dialog stays.
   */
  run: (result: PromiseLike<unknown>, answered?: () => boolean) => void;
  /** Closes once `form` is sent with nothing left to correct in it. */
  closeOnSubmit: (form: HTMLFormElement) => void;
}

const AlertDialogContext = createContext<State>({
  open: true,
  working: false,
  running: { current: false },
  pending: { current: false },
  opener: { current: null },
  run: () => {},
  closeOnSubmit: () => {},
});

/**
 * Whether a form, as it was sent, marked something in it invalid. What the
 * browser refuses itself is not sent at all, so its validity says nothing here.
 */
const refusing = (form: HTMLFormElement) =>
  form.querySelector('[data-invalid]:not([data-disabled])') !== null;

/**
 * The invalid fields a `Form` judges. A control turned off is not judged, though
 * its field may still show what was wrong with it.
 */
const invalid = (form: HTMLFormElement) =>
  Array.from(form.querySelectorAll('[data-field][data-invalid]:not([data-disabled])')).filter(
    (field) => field.querySelector(':is(input, select, textarea):enabled') !== null,
  );

/**
 * Whether the handlers of a `Form` that was sent marked a field. What fails
 * validation only now came after the send, as when the handler empties the form.
 */
const complaining = (form: HTMLFormElement) =>
  invalid(form).some((field) => field.matches('[data-marked]') || !field.querySelector(':invalid'));

/**
 * Whether a `Form` holds something `onConfirm` cannot answer for: any invalid
 * field but one marked by its owner alone, who may take the mark back there.
 */
const failing = (form: HTMLFormElement) =>
  invalid(form).some((field) => !field.matches('[data-marked]')) ||
  // A marked field may fail validation as well.
  Array.from(form.elements).some((element) => {
    const input = element as HTMLInputElement;
    return input.willValidate && !input.validity.valid && input.closest('[data-invalid]') !== null;
  });

type Errors = ReturnType<SentForm['errors']>;

/**
 * Whether a `Form` was given `errors` that say something since it had `before`.
 * One of them on a field its handler also emptied would pass for the emptying.
 */
const told = ({ errors }: SentForm, before: Errors) => {
  const now = errors();
  return now !== before && Object.values(now ?? {}).some((error) => [error].flat().some(Boolean));
};

export type AlertDialogProps<Payload = unknown> = BaseAlertDialog.Root.Props<Payload>;

/**
 * Asks before an action that is hard to undo. A press outside does not close it,
 * and Escape answers as the cancel button does. Takes the props of Base UI's
 * `AlertDialog.Root`, such as `open`, `defaultOpen` and `onOpenChange`.
 */
export function AlertDialog<Payload = unknown>({
  open,
  defaultOpen = false,
  onOpenChange,
  actionsRef,
  ...props
}: AlertDialogProps<Payload>) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const isOpen = open ?? uncontrolled;
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [working, setWorking] = useState(false);
  // A dialog on its way out keeps its spinner, until it is opened again.
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setWorking(false);
  }

  const actions = useRef<BaseAlertDialog.Root.Actions>(null);
  useImperativeHandle(
    actionsRef,
    () => ({
      close: () => actions.current?.close(),
      unmount: () => actions.current?.unmount(),
    }),
    [],
  );

  // Asks `answered` once what a promise set has been drawn. An update of our own
  // goes in line behind those, which a timer alone would not.
  const [question, setQuestion] = useState<() => void>();
  useEffect(() => {
    if (!question) return;
    // Later still: a `Form` takes its `errors` in a second pass.
    const later = setTimeout(question);
    return () => clearTimeout(later);
  }, [question]);

  const opener = useRef<Element | null>(null);
  const running = useRef(false);
  const pending = useRef(false);
  const openNow = useRef(isOpen);
  // Counts the openings, so that an answer to an earlier question closes nothing.
  const session = useRef(0);
  const shows = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    openNow.current = isOpen;
    if (!isOpen) return;
    session.current += 1;
    running.current = false;
    clearTimeout(shows.current);
  }, [isOpen]);

  const run = useCallback((result: PromiseLike<unknown>, answered?: () => boolean) => {
    const asked = session.current;
    const current = () => session.current === asked && openNow.current;
    running.current = true;
    // Not at once: a promise that has already settled shows no spinner.
    shows.current = setTimeout(() => setWorking(true));
    const settle = () => {
      if (session.current !== asked) return;
      running.current = false;
      clearTimeout(shows.current);
    };
    const done = () => {
      const close = current();
      settle();
      if (!close) return;
      setWorking(false);
      // What was not sent, or came back refused, still holds what was typed.
      if (!answered || answered()) actions.current?.close();
    };
    result.then(
      // Not at once where a form was to be sent: a promise can settle before the
      // press that returned it has sent it.
      answered ? () => setQuestion(() => done) : done,
      (error: unknown) => {
        const here = current();
        settle();
        if (here) setWorking(false);
        // The dialog stays for another try; the error is not swallowed.
        reportError(error);
      },
    );
  }, []);

  const awaited = useRef<() => void>(undefined);
  const closeOnSubmit = useCallback((form: HTMLFormElement) => {
    awaited.current?.();
    const asked = session.current;
    const held = forms.get(form);
    const sent = () => {
      // Heard before the `Form` has judged what is submitted.
      const before = held?.sends;
      const errors = held?.errors();
      // Once the form's own handlers have run and what they found is drawn.
      setTimeout(() => {
        if (session.current !== asked || !openNow.current) return;
        const stays = held
          ? held.sends === before || told(held, errors) || complaining(form)
          : refusing(form);
        if (stays) return;
        awaited.current?.();
        actions.current?.close();
      });
    };
    form.addEventListener('submit', sent, true);
    awaited.current = () => form.removeEventListener('submit', sent, true);
  }, []);

  const change: AlertDialogProps<Payload>['onOpenChange'] = (next, details) => {
    // The action is under way: Escape must not stand in for a disabled Cancel.
    if (!next && details.reason === 'escape-key' && (running.current || pending.current)) {
      details.cancel();
      return;
    }
    if (next) opener.current = details.trigger ?? null;
    onOpenChange?.(next, details);
    if (!details.isCanceled) setUncontrolled(next);
  };

  return (
    <AlertDialogContext
      value={{ open: isOpen, working, running, pending, opener, run, closeOnSubmit }}
    >
      <BaseAlertDialog.Root
        {...props}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={change}
        actionsRef={actions}
      />
    </AlertDialogContext>
  );
}

/** Opens the alert dialog. Pass the button as `render`. */
export const AlertDialogTrigger = BaseAlertDialog.Trigger;

/** Props for one of the two buttons; its variant, size and state are the dialog's. */
export type AlertDialogButtonProps = Omit<
  ButtonProps,
  'variant' | 'size' | 'children' | 'loading' | 'disabled' | 'render'
>;

/** Besides these, takes every prop of Base UI's `AlertDialog.Popup`, `ref` included. */
export interface AlertDialogContentProps extends Omit<
  BaseAlertDialog.Popup.Props,
  'className' | 'title'
> {
  /** Merged with the dialog's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /**
   * The mark, its colour and, for `danger`, a red confirm button.
   * @default 'neutral'
   */
  tone?: AlertDialogTone;
  /**
   * `centered` is narrower, centres the text and stacks full-width buttons,
   * the confirm button first.
   * @default 'default'
   */
  layout?: AlertDialogLayout;
  /** The question, and the accessible name of the dialog. A change of plain text cross-fades. */
  title: ReactNode;
  /** What happens on confirming, and the accessible description of the dialog. */
  description?: ReactNode;
  /** The glyph in the round mark; `null` leaves the mark out. Defaults to that of the tone. */
  icon?: ReactNode;
  /**
   * Between the description and the buttons, such as a field to type a name in.
   * Its first field takes focus when the dialog opens.
   */
  children?: ReactNode;
  /** @default 'Cancel' */
  cancelLabel?: ReactNode;
  /** Say what happens, such as "Delete project". @default 'Continue' */
  confirmLabel?: ReactNode;
  /**
   * Runs on the confirm button; the dialog then closes. Return a promise to keep
   * it open and pending until the promise resolves: if it rejects, the dialog
   * stays for another try and the error is reported as uncaught. Call
   * `event.preventDefault()` to keep it open and close it yourself with `open`.
   * A confirm button that submits a form does not run it, nor close the dialog,
   * while something in the form is refused or fails validation. An `error` of
   * your own does not hold it back: take it back here, before the first `await`,
   * or the `Form` will not send and the dialog stays. It stays as well when the
   * `Form` was sent and a field is then marked wrong, as with what a server says.
   */
  onConfirm?: (event: MouseEvent<HTMLButtonElement>) => unknown;
  /**
   * The Figma "Pending" state: a spinner in the confirm button, a disabled
   * cancel button, and Escape does nothing. A returned promise sets it by itself.
   * @default false
   */
  pending?: boolean;
  /** Disables the confirm button, such as until a name is typed. @default false */
  confirmDisabled?: boolean;
  /** Passed to the cancel button. */
  cancelProps?: AlertDialogButtonProps;
  /**
   * Passed to the confirm button, such as `loadingLabel`, what a screen reader
   * hears when it starts to pend, or `type` and `form` to submit a form.
   */
  confirmProps?: AlertDialogButtonProps;
  /** Where the dialog is portalled to. @default document.body */
  container?: BaseAlertDialog.Portal.Props['container'];
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function';

type ButtonEvent<E> = E & { preventBaseUIHandler: () => void };

/** Neither the button's own action nor the dialog's. */
function ignore(event: ButtonEvent<{ preventDefault: () => void }>) {
  event.preventDefault();
  event.preventBaseUIHandler();
}

/** The content of the dialog, its backdrop included. */
export function AlertDialogContent({
  className,
  tone = 'neutral',
  layout = 'default',
  title,
  description,
  icon = marks[tone].icon,
  children,
  cancelLabel = 'Cancel',
  confirmLabel = 'Continue',
  onConfirm,
  pending = false,
  confirmDisabled = false,
  cancelProps,
  confirmProps,
  initialFocus,
  ...props
}: AlertDialogContentProps) {
  const state = useContext(AlertDialogContext);
  const { open, running, opener } = state;
  const centered = layout === 'centered';
  const busy = pending || state.working;

  // What it showed last while open: a dialog that closes does not change under
  // the fade, when the parent resets its state in the same breath.
  const [held, setHeld] = useState({ busy, confirmDisabled });
  if (open && (held.busy !== busy || held.confirmDisabled !== confirmDisabled)) {
    setHeld({ busy, confirmDisabled });
  }
  const shown = open ? { busy, confirmDisabled } : held;

  const pendingRef = state.pending;
  useLayoutEffect(() => {
    pendingRef.current = pending;
    return () => {
      pendingRef.current = false;
    };
  }, [pendingRef, pending]);

  const cancelRef = useRef<HTMLButtonElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const focusKeeper = useFocusKeeper();
  const hasDescription = has(description);
  const hasBody = has(children);
  const hasIcon = has(icon);

  // A part on its way out is inert, which would drop its focus on <body>.
  useLayoutEffect(() => {
    const parts = [
      [hasDescription, descriptionRef],
      [hasBody, bodyRef],
    ] as const;
    for (const [present, part] of parts) {
      if (!present && part.current?.contains(document.activeElement)) cancelRef.current?.focus();
    }
  }, [hasDescription, hasBody]);

  // A held Enter must not answer what it has just opened.
  const onKeyDown = (event: ButtonEvent<KeyboardEvent>) => {
    if (event.repeat && event.key === 'Enter') ignore(event);
  };

  const cancel = (event: ButtonEvent<MouseEvent>) => {
    // The second click of a double-click that began outside the dialog.
    if (event.detail > 1 || running.current) ignore(event);
  };

  const confirm = (event: ButtonEvent<MouseEvent<HTMLButtonElement>>) => {
    if (event.detail > 1 || running.current) return ignore(event);
    const button = event.currentTarget;
    const form = button.type === 'submit' ? button.form : null;
    // A `Form` judges its fields only as it is sent: it is asked to now.
    const held = form ? forms.get(form) : undefined;
    if (held) flushSync(held.judge);
    const sends = held?.sends;
    const errors = held?.errors();
    // The form will not be sent: the dialog stays, for it to say why.
    const refused = held
      ? failing(form!)
      : form && !form.noValidate && !button.formNoValidate && !form.checkValidity();
    if (refused) {
      // With nothing to run first, one sent from code once it is right closes it.
      if (held && !onConfirm) state.closeOnSubmit(form!);
      return event.preventBaseUIHandler();
    }
    const result = onConfirm?.(event);
    if (event.defaultPrevented) event.preventBaseUIHandler();
    else if (isThenable(result)) {
      event.preventBaseUIHandler();
      const answered =
        held && (() => held.sends !== sends && !told(held, errors) && !complaining(form!));
      state.run(result, answered);
    } else if (form) {
      event.preventBaseUIHandler();
      state.closeOnSubmit(form);
    }
  };

  const mark = (
    <span
      className={cn(
        'grid place-items-center rounded-full motion-state',
        marks[tone].className,
        centered ? 'size-12 [&_svg]:size-6' : 'size-10 [&_svg]:size-5',
      )}
    >
      <IconSwap>{icon}</IconSwap>
    </span>
  );

  const heading = (
    <BaseDialog.Title
      className={cn('min-w-0 text-heading-h4', centered ? 'text-center' : 'flex-1')}
    >
      <Crossfade resize swapKey={textKey(title)}>
        {title}
      </Crossfade>
    </BaseDialog.Title>
  );

  // A label too long for the dialog may break anywhere, rather than stick out.
  const buttonClass = (given?: string) => cn('wrap-anywhere', centered && 'w-full', given);
  const label = (text: ReactNode) => (
    <Crossfade resize="both" swapKey={textKey(text)}>
      {text}
    </Crossfade>
  );

  const cancelButton = (
    <BaseDialog.Close
      ref={cancelRef}
      onClick={cancel}
      onKeyDown={onKeyDown}
      render={
        <Button
          {...cancelProps}
          className={buttonClass(cancelProps?.className)}
          variant="ghost"
          size="md"
          disabled={shown.busy}
          // Focus stays on it when it is disabled under it.
          focusableWhenDisabled
        />
      }
    >
      {label(cancelLabel)}
    </BaseDialog.Close>
  );

  const confirmButton = (
    <BaseDialog.Close
      key="confirm"
      onClick={confirm}
      onKeyDown={onKeyDown}
      render={
        <Button
          {...confirmProps}
          className={buttonClass(confirmProps?.className)}
          variant={tone === 'danger' ? 'danger' : 'primary'}
          size="md"
          loading={shown.busy}
          disabled={shown.confirmDisabled}
          focusableWhenDisabled
        />
      }
    >
      {label(confirmLabel)}
    </BaseDialog.Close>
  );

  return (
    // A button group around the dialog's root is not around its buttons: React
    // would hand them its `disabled` and size all the same.
    <ButtonGroupContext value={null}>
      <DialogSurface
        // Said again, so that it holds inside any dialog root.
        role="alertdialog"
        // The least destructive control, unless there is something to type first.
        initialFocus={
          initialFocus ?? (() => firstFieldIn(bodyRef.current) ?? cancelRef.current ?? true)
        }
        {...props}
        opener={opener}
        className={cn(centered ? 'w-80' : 'w-100', className)}
      >
        {centered ? (
          <>
            <EaseHeight>
              <Presence present={hasIcon}>
                <div aria-hidden className="flex justify-center pb-4 motion-fade">
                  {mark}
                </div>
              </Presence>
            </EaseHeight>
            {heading}
          </>
        ) : (
          <div className="flex items-center">
            <Presence present={hasIcon}>
              <span aria-hidden className="me-3 grid size-10 shrink-0 alert-dialog-mark">
                {mark}
              </span>
            </Presence>
            {heading}
          </div>
        )}
        {/* The space above each part is inside it, so it opens and closes with it. */}
        <EaseHeight>
          <Presence present={hasDescription}>
            <div ref={descriptionRef} className={cn('motion-fade', centered ? 'pt-1.5' : 'pt-4')}>
              <BaseDialog.Description
                className={cn('text-body-md text-text-muted', centered && 'text-center')}
              >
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
        {/* The DOM order is the order on screen, and so the Tab order. */}
        <div
          ref={focusKeeper}
          className={cn('flex gap-2 pt-4', centered ? 'flex-col' : 'flex-wrap justify-end')}
        >
          {centered ? (
            [
              confirmButton,
              <div key="cancel" className="flex flex-col">
                {cancelButton}
              </div>,
            ]
          ) : (
            <>
              {/* Room for the spinner the confirm button grows into, so that the
                  two wrap the same way before and while it is there. */}
              <div
                key="cancel"
                data-pending={shown.busy || confirmProps?.leftIcon ? '' : undefined}
                className="flex max-w-full justify-end alert-dialog-spinner-room"
              >
                {cancelButton}
              </div>
              {confirmButton}
            </>
          )}
        </div>
      </DialogSurface>
    </ButtonGroupContext>
  );
}
