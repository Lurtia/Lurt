'use client';

import { Input } from '@base-ui/react/input';
import { Image as ImageIcon, Upload, User } from 'lucide-react';
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Avatar, type AvatarColor } from '../../data/avatar/avatar';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Button } from '../button/button';
import { AutoHeight } from '../field/auto-height';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { InField } from '../field/in-field';
import { useFieldValue } from '../field/use-field-value';
import {
  defaultRejectionMessage,
  sortFiles,
  type FileLimits,
  type FileRejection,
} from '../file-upload/files';
import { useFileDrag, usePageDropGuard } from '../file-upload/use-file-drag';
import { useFileInput, useInputAttributes } from '../file-upload/use-file-input';
import { useFormReset } from '../select/use-form-reset';
import { usePreview } from './use-preview';

/** Besides these, takes every prop of a `<div>`, which is the drop target. */
export interface PictureFieldProps
  extends
    Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children' | 'color'>,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /**
   * The picture: the address of a saved one, the file that was picked, or `null`
   * for none.
   */
  value?: File | string | null;
  /** The picture at first, and after a form reset. @default null */
  defaultValue?: File | string | null;
  /**
   * Called with the file that was picked, or `null` when the picture is removed.
   * Upload it here or on submit; nothing is uploaded by the field.
   */
  onValueChange?: (value: File | null) => void;
  /** @default 'circle' */
  shape?: 'circle' | 'square';
  /** The picture is 56 or 80px. @default 'lg' */
  size?: 'md' | 'lg';
  /** Shown while there is no picture, in place of the icon. */
  initials?: string;
  /**
   * The colour of the initials or the icon shown while there is no picture, one
   * of those of an `Avatar`. Grey without it.
   */
  color?: AvatarColor;
  /** Names the picture. Leave it out where the label says enough. */
  alt?: string;
  /** As on a file input. Dropped and pasted files are held to it too. @default 'image/*' */
  accept?: string;
  /** The largest file that is taken, in bytes. */
  maxSize?: number;
  /** As on a file input: which camera to take a picture with on a phone. */
  capture?: ComponentProps<'input'>['capture'];
  /** The button while there is no picture. @default 'Upload photo' */
  uploadLabel?: string;
  /** The button while there is one. @default 'Change photo' */
  changeLabel?: string;
  /** @default 'Remove' */
  removeLabel?: string;
  /** What a screen reader hears after a picture is picked. @default 'Picture selected' */
  selectedMessage?: string;
  /** What a screen reader hears after the picture is removed. @default 'Picture removed' */
  removedMessage?: string;
  /** Called with the files that `accept` or `maxSize` turned down. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /**
   * The message shown for a file that was turned down, in place of the helper.
   * @default such as 'This file is too large'
   */
  rejectionMessage?: (rejections: readonly FileRejection[], limits: FileLimits) => ReactNode;
  /**
   * The name a picked file is submitted under. A native form sends nothing for a
   * picture that is kept or removed; `onValueChange` and the values of a `Form`
   * tell those apart.
   */
  name?: string;
  /** The id of the form the field belongs to, when it is outside it. */
  form?: string;
  /** The form cannot be submitted without a picture. @default false */
  required?: boolean;
  /** The error of a form submitted without a required picture. @default the browser's own */
  requiredMessage?: string;
  /** @default false */
  disabled?: boolean;
  /**
   * Why the picture cannot be changed now, such as `Needs a connection`. The
   * buttons then look disabled and do nothing, and no drop or paste is taken,
   * but they stay in the Tab order, as with `unavailable` on a `Button`: the
   * reason is their description, and shows under hover, keyboard focus or a
   * press. The picture the field has is still submitted.
   */
  unavailable?: string;
  /**
   * Stops the browser from opening a file dropped anywhere else on the page
   * while the field is there.
   * @default true
   */
  preventPageDrop?: boolean;
  /** The file input. */
  inputRef?: Ref<HTMLInputElement>;
  /** The button that opens the file dialog. */
  buttonRef?: Ref<HTMLButtonElement>;
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

const sizes = {
  md: { avatar: 'xl', box: 'size-14', radius: 'rounded-lg', icon: 'size-6!' },
  lg: { avatar: '2xl', box: 'size-20', radius: 'rounded-xl', icon: 'size-8!' },
} as const;

const note = 'block pt-2 text-body-xs motion-state';

/**
 * Picks the picture of a person or a thing: shows it, and replaces or removes it
 * with a button, a drop or a paste. It uploads nothing: the file that was picked
 * is its value and is submitted with a form.
 */
export function PictureField({
  className,
  label,
  helper,
  error,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  shape = 'circle',
  size = 'lg',
  initials,
  color,
  alt,
  accept = 'image/*',
  maxSize,
  capture,
  uploadLabel = 'Upload photo',
  changeLabel = 'Change photo',
  removeLabel = 'Remove',
  selectedMessage = 'Picture selected',
  removedMessage = 'Picture removed',
  onFilesRejected,
  rejectionMessage = defaultRejectionMessage,
  name,
  form,
  required = false,
  requiredMessage,
  disabled: disabledProp = false,
  unavailable,
  preventPageDrop = true,
  inputRef,
  buttonRef,
  ref,
  onPaste,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: PictureFieldProps) {
  const id = useId();
  const labelId = `${id}label`;
  const noteId = `${id}note`;
  const inField = useContext(InField);

  const [own, setOwn] = useState<File | string | null>(defaultValue);
  const value = valueProp === undefined ? own : valueProp || null;
  const file = value !== null && typeof value !== 'string' ? value : undefined;
  const files = file ? [file] : [];
  const source = usePreview(value);

  /** What the last pick could not take, and how many picks have failed. */
  const [rejected, setRejected] = useState<readonly FileRejection[]>([]);
  const [missing, setMissing] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // A picture from anywhere answers `required`, and replaces what was refused.
  const [held, setHeld] = useState(value);
  if (held !== value) {
    setHeld(value);
    if (value !== null && missing !== null) setMissing(null);
  }

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const input = useRef<HTMLInputElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const setButton = useCallback(
    (element: HTMLButtonElement | null) => {
      button.current = element;
      if (typeof buttonRef === 'function') buttonRef(element);
      else if (buttonRef) buttonRef.current = element;
    },
    [buttonRef],
  );

  const attributes = useInputAttributes(input);
  const disabled = disabledProp || attributes.disabled || Boolean(inField?.disabled);
  // Nothing changes the picture now, for one reason or the other.
  const locked = disabled || Boolean(unavailable);
  const native = useFileInput(input, files);
  // A Lurt Form does not fire `invalid`: it shows the input's own message.
  const unmet = required && value === null;
  useLayoutEffect(() => {
    const element = input.current;
    if (!unmet || !requiredMessage || !element) return;
    element.setCustomValidity(requiredMessage);
    return () => element.setCustomValidity('');
  }, [unmet, requiredMessage]);
  // The input holds a path: the picture is what a Form and a Field are given.
  // After the validity, which a Field that judges again reads.
  useFieldValue(
    value,
    () => (input.current?.matches(':disabled') ? undefined : input.current?.name),
    { control: input },
  );

  const resetRef = useFormReset(inputRef, () => {
    setOwn(defaultValue);
    setRejected([]);
    setMissing(null);
    const kept = valueProp === undefined ? defaultValue : valueProp;
    native.restore(kept && typeof kept !== 'string' ? [kept] : []);
  });
  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      resetRef(element);
    },
    [resetRef],
  );

  // What a screen reader is told of what happened, cleared again afterwards.
  const region = useRef<HTMLSpanElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const say = useCallback((text: () => string) => {
    timers.current.forEach(clearTimeout);
    if (region.current) region.current.textContent = '';
    timers.current = [
      // A region that is changed twice at once is read once, or not at all.
      setTimeout(() => region.current && (region.current.textContent = text()), 100),
      setTimeout(() => region.current && (region.current.textContent = ''), 5000),
    ];
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const limits: FileLimits = { accept, maxSize, multiple: false };
  const noteText = useRef<HTMLSpanElement>(null);
  const spoken = useRef(attempt);
  useEffect(() => {
    if (spoken.current === attempt) return;
    spoken.current = attempt;
    say(() => noteText.current?.textContent ?? '');
  }, [attempt, say]);

  const take = (incoming: File[]) => {
    if (locked || !incoming.length) return;
    const result = sortFiles(incoming, files.length, limits);
    setRejected(result.rejected);
    setMissing(null);
    if (result.rejected.length) {
      setAttempt((current) => current + 1);
      onFilesRejected?.(result.rejected);
    }
    const [next] = result.accepted;
    if (!next) return;
    setOwn(next);
    onValueChange?.(next);
    if (!result.rejected.length) say(() => selectedMessage);
  };

  const remove = () => {
    // The button leaves: focus goes to the one that stays.
    button.current?.focus();
    setOwn(null);
    setRejected([]);
    onValueChange?.(null);
    say(() => removedMessage);
  };

  const drag = useFileDrag(root, { disabled: locked, onDrop: take });
  usePageDropGuard(root, preventPageDrop);

  const open = () => {
    if (!locked) input.current?.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (native.isOwn()) return;
    const picked = Array.from(event.currentTarget.files ?? []);
    // The dialog put only the new pick there.
    native.restore(files);
    take(picked);
  };

  const handleInvalid = (event: FormEvent<HTMLInputElement>) => {
    // Only a native form asks this way: a Lurt Form validates through the Field.
    // Instead of the browser's bubble, which would point at a hidden input.
    event.preventDefault();
    const element = event.currentTarget;
    setRejected([]);
    setMissing(element.validationMessage);
    setAttempt((current) => current + 1);
    const first = Array.from(element.form?.elements ?? []).find((control) => {
      const { willValidate, validity } = control as HTMLInputElement;
      return willValidate && !validity.valid;
    });
    if (first === element) button.current?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || locked) return;
    const pasted = Array.from(event.clipboardData.files);
    if (!pasted.length) return;
    event.preventDefault();
    take(pasted);
  };

  const compose =
    (first: ((event: DragEvent<HTMLDivElement>) => void) | undefined, second: typeof first) =>
    (event: DragEvent<HTMLDivElement>) => {
      first?.(event);
      second?.(event);
    };

  const problem = disabled
    ? null
    : (missing ?? (rejected.length ? rejectionMessage(rejected, limits) : null));
  const hint = !inField && present(helper) ? helper : null;
  const [noteShown, noteKind] = present(problem) ? [problem, 'problem'] : [hint, 'hint'];
  const invalid = !disabled && (present(problem) || present(error) || attributes.invalid);

  const look = sizes[size];
  const pickLabel = value === null ? uploadLabel : changeLabel;
  const faint = disabled && 'text-disabled-text forced-colors:text-[GrayText]';

  return (
    <FieldFrame className={cn('min-w-0', className)} error={error} disabled={disabledProp}>
      <div
        {...props}
        ref={root}
        role="group"
        aria-labelledby={
          labelledBy ?? (inField ? inField.labelId : present(label) ? labelId : undefined)
        }
        data-picture-field=""
        // The buttons copy the description of the input, a moment after a Form
        // has moved the focus to them: an error is announced all the same.
        data-described-late=""
        data-dragging={drag.over ? '' : undefined}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-unavailable={unavailable ? '' : undefined}
        className="group/picture relative flex w-full flex-col"
        onPaste={handlePaste}
        onDragEnter={compose(onDragEnter, drag.handlers.onDragEnter)}
        onDragOver={compose(onDragOver, drag.handlers.onDragOver)}
        onDragLeave={compose(onDragLeave, drag.handlers.onDragLeave)}
        onDrop={compose(onDrop, drag.handlers.onDrop)}
      >
        {present(label) && !inField ? (
          <span
            id={labelId}
            data-field-label=""
            data-disabled={disabled ? '' : undefined}
            // Disabled text may be faint only if it says that it is disabled.
            aria-disabled={disabled || undefined}
            className={fieldLabel}
          >
            {label}
          </span>
        ) : null}
        <div className={cn('flex items-center', size === 'lg' ? 'gap-4' : 'gap-3')}>
          {/* A press opens the dialog too; the button beside it is the control. */}
          <span
            data-picture=""
            // Faded initials may be so only if they say that they are disabled.
            aria-disabled={locked || undefined}
            onClick={(event: MouseEvent) => {
              event.preventDefault();
              open();
            }}
            className={cn(
              'flex shrink-0 outline-2 outline-offset-2 outline-transparent motion-state outline-dashed',
              'group-data-dragging/picture:outline-accent',
              'forced-colors:outline-[Canvas] forced-colors:group-data-dragging/picture:outline-[Highlight]',
              shape === 'circle' ? 'rounded-full' : look.radius,
              locked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            )}
          >
            <Avatar
              size={look.avatar}
              color={color}
              src={source}
              alt={alt ?? ''}
              initials={initials}
              icon={
                shape === 'circle' ? (
                  <User className={look.icon} />
                ) : (
                  <ImageIcon className={look.icon} />
                )
              }
              className={cn(
                look.box,
                !initials && !color && 'bg-row',
                shape === 'square' && [look.radius, '**:rounded-[inherit] after:rounded-[inherit]'],
              )}
            />
          </span>
          <div className="min-w-0 flex-1">
            {/* The margin keeps the rings of the buttons inside what eases its height. */}
            <AutoHeight className="-m-1">
              <div className="flex flex-col p-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    ref={setButton}
                    variant={value === null ? 'primary' : 'secondary'}
                    leadingIcon={value === null ? <Upload /> : undefined}
                    disabled={disabled}
                    {...(unavailable && { unavailable })}
                    onClick={open}
                    aria-describedby={
                      cn(present(noteShown) && noteId, attributes.describedBy, describedBy) ||
                      undefined
                    }
                  >
                    <Crossfade resize="both" swapKey={pickLabel} className="whitespace-nowrap">
                      {pickLabel}
                    </Crossfade>
                  </Button>
                  <Presence present={value !== null}>
                    <span className="flex motion-fade">
                      <Button
                        variant="ghost"
                        disabled={disabled}
                        {...(unavailable && { unavailable })}
                        onClick={remove}
                      >
                        {removeLabel}
                      </Button>
                    </span>
                  </Presence>
                </div>
                <Crossfade
                  as="div"
                  swapKey={`${noteKind}:${typeof noteShown === 'string' ? noteShown : present(noteShown)}`}
                >
                  {present(noteShown) ? (
                    <span
                      aria-disabled={disabled || undefined}
                      className={cn(
                        note,
                        noteKind === 'problem' ? 'text-danger' : 'text-text-muted',
                        faint,
                      )}
                    >
                      {noteShown}
                    </span>
                  ) : null}
                </Crossfade>
              </div>
            </AutoHeight>
          </div>
        </div>
        <Input
          ref={setInput}
          type="file"
          name={name}
          form={form}
          accept={accept}
          capture={capture}
          required={unmet}
          disabled={disabledProp}
          tabIndex={-1}
          aria-hidden
          // Reached only by a Form that focuses its first invalid control.
          onFocus={() => button.current?.focus()}
          onChange={handleChange}
          onClick={(event) => {
            // The click that opens the dialog is not one on the field.
            event.stopPropagation();
            // A <label> of the field reaches the input past the buttons.
            if (unavailable) event.preventDefault();
          }}
          onInvalid={handleInvalid}
          className="pointer-events-none absolute bottom-0 left-1/2 size-px opacity-0"
        />
        {/* The note by itself: the one on screen is crossfading with the last. */}
        {present(noteShown) ? (
          <span ref={noteText} id={noteId} hidden>
            {noteShown}
          </span>
        ) : null}
        <span ref={region} role="status" className="sr-only" />
      </div>
    </FieldFrame>
  );
}
