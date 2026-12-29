'use client';

import { Input } from '@base-ui/react/input';
import { Upload } from 'lucide-react';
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
import { Crossfade } from '../../feedback/shared/crossfade';
import { Button } from '../button/button';
import { FieldFrame } from '../field/field-frame';
import { FormValues, InField } from '../field/in-field';
import { useFieldValue } from '../field/use-field-value';
import { useFormReset } from '../select/use-form-reset';
import { defaultRejectionMessage, sortFiles, type FileLimits, type FileRejection } from './files';
import { useFileDrag, usePageDropGuard } from './use-file-drag';
import { useFileInput, useInputAttributes } from './use-file-input';

/**
 * Besides these, takes every prop of a `<div>`, which is the drop target around
 * the whole thing.
 */
export interface DropzoneProps extends Omit<
  ComponentProps<'div'>,
  'title' | 'defaultValue' | 'onChange' | 'children'
> {
  /** The first line. @default 'Drop files here', or 'Drop a file here' without `multiple` */
  title?: ReactNode;
  /** The line under it, such as the types and sizes that are taken. */
  description?: ReactNode;
  /** The first line while files are over the dropzone. @default 'Drop to upload' */
  dragTitle?: ReactNode;
  /** The text of the button. @default 'Browse files', or 'Browse file' without `multiple` */
  browseLabel?: ReactNode;
  /** The icon in the circle. @default an upload arrow */
  icon?: ReactNode;
  /**
   * The files that are taken, as on a file input: `.pdf`, `image/png`,
   * `video/*`, separated by commas. Dropped and pasted files are held to it too.
   */
  accept?: string;
  /** Takes several files; each new choice is added to the ones held. @default false */
  multiple?: boolean;
  /** The largest file that is taken, in bytes. */
  maxSize?: number;
  /** How many files may be held at once, with `multiple`. */
  maxFiles?: number;
  /** As on a file input: which camera or microphone to record with on a phone. */
  capture?: ComponentProps<'input'>['capture'];
  /** The files that are held, which a form submits. */
  value?: readonly File[];
  /** The files at first, and after a form reset. @default [] */
  defaultValue?: readonly File[];
  /** Called with all the files to hold when some are chosen. */
  onValueChange?: (files: File[]) => void;
  /** Called with the files that one choice, drop or paste added: start uploading them here. */
  onFilesAdded?: (files: File[]) => void;
  /** Called with the files that `accept`, `maxSize` or the count turned down. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /**
   * The error shown for files that were turned down, in place of the title.
   * @default such as 'This file is too large'
   */
  rejectionMessage?: (rejections: readonly FileRejection[], limits: FileLimits) => ReactNode;
  /**
   * Marks the dropzone invalid. A message takes the place of the title; `true`
   * keeps the title.
   */
  error?: ReactNode;
  /** The name the files are submitted under. */
  name?: string;
  /** The id of the form the files belong to, when the dropzone is outside it. */
  form?: string;
  /** The form cannot be submitted without a file. @default false */
  required?: boolean;
  /** The error of a form submitted without a required file. @default the browser's own */
  requiredMessage?: ReactNode;
  /** @default false */
  disabled?: boolean;
  /**
   * Stops the browser from opening a file dropped anywhere else on the page
   * while the dropzone is there.
   * @default true
   */
  preventPageDrop?: boolean;
  /** The file input. */
  inputRef?: Ref<HTMLInputElement>;
  /** The button that opens the file dialog. */
  buttonRef?: Ref<HTMLButtonElement>;
}

const none: readonly File[] = [];

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

/** The dashed border: Figma's 6 by 6, which a CSS border cannot draw. */
function Dashes() {
  return (
    // Half of the stroke falls outside and is clipped: an inside border.
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
    >
      <svg className="block size-full overflow-visible">
        <rect
          width="100%"
          height="100%"
          rx="24"
          fill="none"
          strokeDasharray="6 6"
          className={cn(
            'stroke-line-input stroke-2 motion-dropzone-border',
            'group-data-dragging/dropzone:stroke-accent group-data-dragging/dropzone:stroke-4',
            'group-data-invalid/dropzone:stroke-danger',
            'group-data-disabled/dropzone:stroke-disabled-text',
            'forced-colors:stroke-[CanvasText]',
            // Its red is dropped there: a wider line says it beside the text.
            'forced-colors:group-data-invalid/dropzone:stroke-[CanvasText]',
            'forced-colors:group-data-invalid/dropzone:stroke-4',
            'forced-colors:group-data-dragging/dropzone:stroke-[Highlight]',
            'forced-colors:group-data-disabled/dropzone:stroke-[GrayText]',
          )}
        />
      </svg>
    </span>
  );
}

/**
 * A place to drop files, with a button that opens the file dialog; a press
 * anywhere on it does the same, and files can be pasted while it has the focus. It holds the
 * files in a native file input, so a `name` submits them with the form, and it
 * uploads nothing. It does not list them: put a `FileRowList` by it, or use
 * `FileUpload`.
 */
export function Dropzone({
  title: titleProp,
  description,
  dragTitle = 'Drop to upload',
  browseLabel: browseProp,
  icon,
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  capture,
  value: valueProp,
  defaultValue,
  onValueChange,
  onFilesAdded,
  onFilesRejected,
  rejectionMessage = defaultRejectionMessage,
  error,
  name,
  form,
  required = false,
  requiredMessage,
  disabled: disabledProp = false,
  preventPageDrop = true,
  inputRef,
  buttonRef,
  ref,
  className,
  onClick,
  onPaste,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  'aria-describedby': describedBy,
  ...props
}: DropzoneProps) {
  const id = useId();
  const errorId = `${id}error`;
  const descriptionId = `${id}description`;
  const inField = useContext(InField);
  const inForm = useContext(FormValues) !== null;

  const [own, setOwn] = useState<readonly File[]>(defaultValue ?? none);
  const files = valueProp ?? own;
  /** What the last choice could not take, and how many choices have failed. */
  const [rejected, setRejected] = useState<readonly FileRejection[]>([]);
  const [missing, setMissing] = useState<ReactNode>(null);
  const [attempt, setAttempt] = useState(0);

  // Taking a file away makes room, and a file answers `required`.
  const [count, setCount] = useState(files.length);
  if (count !== files.length) {
    setCount(files.length);
    if (files.length < count && rejected.length) setRejected([]);
    if (files.length && missing !== null) setMissing(null);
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
  const held = useFileInput(input, files);
  // A Lurt Form does not fire `invalid`: it shows the input's own message.
  const unmet = required && !files.length && typeof requiredMessage === 'string';
  useLayoutEffect(() => {
    const element = input.current;
    if (!unmet || !element) return;
    element.setCustomValidity(requiredMessage as string);
    return () => element.setCustomValidity('');
  }, [unmet, requiredMessage]);
  // The input holds a path: the files are what a Form and a Field are given.
  // After the validity, which a Field that judges again reads.
  useFieldValue(
    files,
    () => (input.current?.matches(':disabled') ? undefined : input.current?.name),
    { control: input },
  );

  const resetRef = useFormReset(inputRef, () => {
    const initial = defaultValue ?? none;
    setOwn(initial);
    setRejected([]);
    setMissing(null);
    held.restore(valueProp ?? initial);
  });
  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      resetRef(element);
    },
    [resetRef],
  );

  const limits: FileLimits = { accept, maxSize, maxFiles, multiple };

  const take = (incoming: File[]) => {
    if (disabled || !incoming.length) return;
    const result = sortFiles(incoming, files.length, limits);
    setRejected(result.rejected);
    setMissing(null);
    if (result.rejected.length) {
      setAttempt((current) => current + 1);
      onFilesRejected?.(result.rejected);
    }
    if (!result.accepted.length) return;
    const next = multiple ? [...files, ...result.accepted] : result.accepted;
    setOwn(next);
    onValueChange?.(next);
    onFilesAdded?.(result.accepted);
  };

  const drag = useFileDrag(root, { disabled, onDrop: take });
  usePageDropGuard(root, preventPageDrop);

  const open = () => {
    if (!disabled) input.current?.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (held.isOwn()) return;
    const picked = Array.from(event.currentTarget.files ?? []);
    // The dialog put only the new pick there.
    held.restore(files);
    take(picked);
  };

  const handleInvalid = (event: FormEvent<HTMLInputElement>) => {
    // Only a native form asks this way: a Lurt Form validates through the Field.
    // Instead of the browser's bubble, which would point at a hidden input.
    event.preventDefault();
    const element = event.currentTarget;
    setMissing(requiredMessage ?? element.validationMessage);
    setAttempt((current) => current + 1);
    const first = Array.from(element.form?.elements ?? []).find((control) => {
      const { willValidate, validity } = control as HTMLInputElement;
      return willValidate && !validity.valid;
    });
    if (first === element) button.current?.focus();
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as Element;
    if (target.closest('button, a, input, label, select, textarea')) return;
    // Selecting the text of the description is not a press.
    if (target.ownerDocument.getSelection()?.toString()) return;
    open();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || disabled) return;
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

  const problem = present(error)
    ? error
    : (missing ?? (rejected.length ? rejectionMessage(rejected, limits) : null));
  const invalid = !disabled && (present(problem) || attributes.invalid);
  // `true` marks it invalid and has nothing to say.
  const message = !disabled && present(problem) && problem !== true ? problem : null;

  const title = titleProp ?? (multiple ? 'Drop files here' : 'Drop a file here');
  const browseLabel = browseProp ?? (multiple ? 'Browse files' : 'Browse file');
  const [shown, kind] = drag.over
    ? [dragTitle, 'drag']
    : message !== null
      ? [message, 'error']
      : [title, 'title'];
  const shownKey = `${kind}:${typeof shown === 'string' ? shown : ''}`;

  // Heard once for each choice that failed, and when an error arrives or changes.
  const region = useRef<HTMLSpanElement>(null);
  const errorText = useRef<HTMLSpanElement>(null);
  const spokenKey = `${attempt}:${message === null ? '' : typeof message === 'string' ? message : 'node'}`;
  const spoken = useRef(spokenKey);
  const failing = message !== null;
  useEffect(() => {
    if (spoken.current === spokenKey) return;
    spoken.current = spokenKey;
    const status = region.current!;
    status.textContent = '';
    if (!failing) return;
    // A region that is changed twice at once is read once, or not at all.
    const say = setTimeout(() => (status.textContent = errorText.current?.textContent ?? ''), 100);
    const hush = setTimeout(() => (status.textContent = ''), 5000);
    return () => {
      clearTimeout(say);
      clearTimeout(hush);
    };
  }, [spokenKey, failing]);

  const faint = disabled && 'text-disabled-text forced-colors:text-[GrayText]';

  const dropzone = (
    <div
      {...props}
      ref={root}
      data-dropzone=""
      data-dragging={drag.over ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn(
        'group/dropzone relative w-full wrap-anywhere',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
      onClick={handleClick}
      onPaste={handlePaste}
      onDragEnter={compose(onDragEnter, drag.handlers.onDragEnter)}
      onDragOver={compose(onDragOver, drag.handlers.onDragOver)}
      onDragLeave={compose(onDragLeave, drag.handlers.onDragLeave)}
      onDrop={compose(onDrop, drag.handlers.onDrop)}
    >
      <div
        data-dropzone-surface=""
        className={cn(
          'relative flex flex-col items-center gap-2 rounded-xl p-[calc(--spacing(6)+1px)] text-center motion-dropzone',
          'bg-surface-raised',
          'group-data-invalid/dropzone:bg-danger-field',
          'group-data-dragging/dropzone:bg-accent-soft group-data-dragging/dropzone:py-6.5',
          'group-data-disabled/dropzone:bg-disabled-bg',
        )}
      >
        <Dashes />
        <span
          aria-hidden
          className={cn(
            'grid size-12 shrink-0 place-items-center rounded-full motion-state [&_svg]:size-5.5',
            drag.over
              ? 'bg-accent text-on-accent forced-colors:text-[Highlight]'
              : invalid
                ? 'bg-surface-raised text-danger'
                : 'bg-row text-text-muted',
            faint,
          )}
        >
          {icon ?? <Upload />}
        </span>
        {/* One box, so that the space above the description comes and goes with it. */}
        <div className="flex w-full flex-col">
          <Crossfade as="div" resize swapKey={shownKey}>
            <span
              aria-disabled={disabled || undefined}
              className={cn(
                'block text-label-lg leading-[18px] font-semibold motion-state',
                kind === 'error' ? 'text-danger' : 'text-text',
                faint,
              )}
            >
              {shown}
            </span>
          </Crossfade>
          <Crossfade
            as="div"
            resize
            swapKey={typeof description === 'string' ? `text:${description}` : 'node'}
          >
            {present(description) ? (
              <span
                id={descriptionId}
                aria-disabled={disabled || undefined}
                className={cn(
                  'block pt-2 text-body-xs leading-[15px] text-text-muted motion-state',
                  faint,
                )}
              >
                {description}
              </span>
            ) : null}
          </Crossfade>
        </div>
        <div
          data-dropzone-action=""
          data-collapsed={drag.over ? '' : undefined}
          className="grid w-full justify-items-center motion-dropzone-action"
        >
          <div className="min-h-0">
            <div className="pt-1">
              <Button
                ref={setButton}
                variant="secondary"
                disabled={disabled}
                onClick={open}
                aria-describedby={
                  cn(
                    message !== null && errorId,
                    inField?.labelId,
                    present(description) && descriptionId,
                    attributes.describedBy,
                    describedBy,
                  ) || undefined
                }
              >
                {browseLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
      <Input
        ref={setInput}
        type="file"
        name={name}
        form={form}
        accept={accept}
        multiple={multiple}
        capture={capture}
        required={required}
        disabled={disabledProp}
        tabIndex={-1}
        aria-hidden
        // Reached only by a Form that focuses its first invalid control.
        onFocus={() => button.current?.focus()}
        onChange={handleChange}
        // The click that opens the dialog is not one more press on the dropzone.
        onClick={(event) => event.stopPropagation()}
        onInvalid={handleInvalid}
        className="pointer-events-none absolute bottom-0 left-1/2 size-px opacity-0"
      />
      {/* The error by itself: the one on screen is crossfading with the title. */}
      {message !== null ? (
        <span ref={errorText} id={errorId} hidden>
          {message}
        </span>
      ) : null}
      <span ref={region} role="status" className="sr-only" />
    </div>
  );

  // A Form knows a control by its Field: one with none has its own here, which
  // says what the Form reports.
  return inForm && !inField ? (
    <FieldFrame disabled={disabledProp}>{dropzone}</FieldFrame>
  ) : (
    dropzone
  );
}
