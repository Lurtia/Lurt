'use client';

import { CircleCheck, FileText, Image, RefreshCw, Trash2, Video, X } from 'lucide-react';
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { Presence } from '../../../lib/presence';
import { useListExiting } from '../../data/internal/list-motion';
import { ProgressBar } from '../../feedback/progress/progress-bar';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconButton } from '../button/icon-button';
import { formatFileSize } from './files';
import { FileRowContext } from './file-row-context';

/** Where the upload of a file stands. */
export type FileRowStatus = 'uploading' | 'done' | 'failed';

/**
 * Besides these, takes every prop of a `<div>`; in a `FileRowList` it is an
 * `<li>`.
 */
export interface FileRowProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The name of the file, which also names the row's buttons. */
  name: string;
  /** In bytes. */
  size?: number | undefined;
  /** The MIME type, which picks the icon; without it the end of the name does. */
  type?: string | undefined;
  /** Another icon in place of the one of the type. */
  icon?: ReactNode;
  /** @default 'uploading' */
  status?: FileRowStatus | undefined;
  /** How much is uploaded, from 0 to 100. @default 0 */
  progress?: number | undefined;
  /**
   * The line under the name while uploading and when done.
   * @default such as '64% · 12 MB of 19 MB', then the size
   */
  meta?: ReactNode;
  /** What went wrong, shown when `failed`. @default 'Upload failed. Try again.' */
  error?: ReactNode;
  /**
   * Gives an uploading row a cancel button and a finished or failed one a remove
   * button. Stop the upload here, and take the row away.
   */
  onRemove?: (() => void) | undefined;
  /** Gives a failed row a retry button. */
  onRetry?: (() => void) | undefined;
  /** Turns the buttons off. @default false */
  disabled?: boolean | undefined;
  /** Writes a size in bytes. @default formatFileSize */
  formatSize?: (bytes: number) => string;
  /**
   * The line under the name while uploading.
   * @default such as '64% · 12 MB of 19 MB'
   */
  formatProgress?: (progress: number, size: number | undefined) => ReactNode;
  /** Names the cancel button. @default (name) => `Cancel upload of ${name}` */
  cancelLabel?: (name: string) => string;
  /** Names the remove button. @default (name) => `Remove ${name}` */
  removeLabel?: (name: string) => string;
  /** Names the retry button. @default (name) => `Retry ${name}` */
  retryLabel?: (name: string) => string;
  /** Names the check mark of a finished upload. @default 'Uploaded' */
  doneLabel?: string;
  /** The `<div>`, or the `<li>` in a `FileRowList`. */
  ref?: Ref<HTMLDivElement>;
}

const cancel = (name: string) => `Cancel upload of ${name}`;
const remove = (name: string) => `Remove ${name}`;
const retry = (name: string) => `Retry ${name}`;

function iconOf(type: string | undefined, name: string) {
  if (type?.startsWith('video/') || (!type && /\.(mp4|m4v|mov|webm|avi|mkv)$/i.test(name))) {
    return <Video />;
  }
  if (
    type?.startsWith('image/') ||
    (!type && /\.(png|jpe?g|gif|webp|avif|svg|heic)$/i.test(name))
  ) {
    return <Image />;
  }
  return <FileText />;
}

// On a row and on the red of a failed one alike, in both themes.
const action = [
  'text-text not-data-disabled:hover:bg-text/8 not-data-disabled:active:bg-text/12',
  'not-data-disabled:active:text-text',
  'focus-visible:not-hover:not-active:bg-transparent',
];

/** A place for a part that joins and leaves, and clips no focus ring at rest. */
const slot = 'flex shrink-0 justify-center motion-collapse-x has-focus-visible:overflow-visible';
const gap = { '--collapse-gap': 'calc(var(--lurt-spacing, 0.25rem) * 3)' } as CSSProperties;

/**
 * One file: its name, how far its upload is, and what can be done about it. It
 * shows what it is told and uploads nothing.
 */
export function FileRow({
  name,
  size,
  type,
  icon,
  status = 'uploading',
  progress = 0,
  meta,
  error = 'Upload failed. Try again.',
  onRemove,
  onRetry,
  disabled = false,
  formatSize = formatFileSize,
  formatProgress,
  cancelLabel = cancel,
  removeLabel = remove,
  retryLabel = retry,
  doneLabel = 'Uploaded',
  className,
  ref,
  ...props
}: FileRowProps) {
  const list = useContext(FileRowContext);
  const exiting = useListExiting();
  const nameId = `${useId()}name`;
  const uploading = status === 'uploading';
  const failed = status === 'failed';

  const share = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 100) : 0;
  const percent = Math.floor(share);
  const line = failed
    ? error
    : (meta ??
      (uploading
        ? (formatProgress?.(percent, size) ??
          (size === undefined
            ? `${percent}%`
            : `${percent}% · ${formatSize((size * share) / 100)} of ${formatSize(size)}`))
        : size !== undefined && formatSize(size)));

  const primary = uploading
    ? onRemove && { key: 'cancel', label: cancelLabel(name), icon: <X key="x" />, run: onRemove }
    : failed && onRetry
      ? { key: 'retry', label: retryLabel(name), icon: <RefreshCw key="retry" />, run: onRetry }
      : onRemove && {
          key: 'remove',
          label: removeLabel(name),
          icon: <Trash2 key="remove" />,
          run: onRemove,
        };

  // The second press of a double click lands on a button that has just become
  // another one: it is not meant for that one.
  const pressed = useRef('');
  const press = (event: MouseEvent) => {
    if (!primary) return;
    if (event.detail > 1 && pressed.current && pressed.current !== primary.key) return;
    pressed.current = primary.key;
    primary.run();
  };

  // The remove button beside retry goes with the failure: focus moves over.
  const second = failed && Boolean(onRetry && onRemove);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const secondSlot = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (second) return;
    const box = secondSlot.current;
    if (box?.contains(activeElementOf(box))) primaryButton.current?.focus();
  }, [second]);

  // In a list, the list says what happened, once for all its rows.
  const seen = useRef<{ status: FileRowStatus; exiting: boolean }>(undefined);
  const [said, setSaid] = useState('');
  const report = list?.report;
  const started = list?.started;
  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = { status, exiting };
    if (!report) return;
    if (!before) {
      if (!started?.current) return;
      report('added', name);
      if (status === 'failed') report('failed', name);
    } else if (before.exiting !== exiting) {
      report(exiting ? 'removed' : 'added', name);
    } else if (!exiting && before.status !== status && status !== 'uploading') {
      report(status, name);
    }
  }, [status, exiting, name, report, started]);

  // On its own, it says that the upload ended.
  const alone = !list;
  const ended = useRef(status);
  // An `error` of elements is read from the line that shows it, in its language.
  const errorLine = useRef<HTMLElement>(null);
  const failure = typeof error === 'string' ? error : undefined;
  useEffect(() => {
    if (ended.current === status) return;
    ended.current = status;
    if (!alone) return;
    setSaid(
      status === 'done'
        ? `${name}: ${doneLabel}`
        : status === 'failed'
          ? `${name}: ${failure ?? errorLine.current?.textContent ?? ''}`
          : '',
    );
  }, [status, alone, name, doneLabel, failure]);

  // The same props either way, so one type stands for both.
  const Box = (list ? 'li' : 'div') as 'div';
  return (
    <Box
      {...props}
      ref={ref}
      data-file-row=""
      data-list-key={list?.listKey}
      data-status={status}
      data-first={list?.first ? '' : undefined}
      data-last={list?.last ? '' : undefined}
      className={cn(
        'relative flex w-full shrink-0 items-center gap-3 py-3 ps-3 pe-2 motion-tile',
        list
          ? 'rounded-md data-first:rounded-t-lg data-last:rounded-b-lg'
          : 'rounded-lg',
        failed ? 'bg-alert-danger' : 'bg-row',
        // Forced colours drop the fill that marks the row off.
        'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full bg-surface-raised motion-state',
          '[&_svg]:size-4.5 [&_svg]:stroke-2',
          failed ? 'text-danger' : 'text-accent',
        )}
      >
        {icon ?? iconOf(type, name)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col wrap-anywhere">
        <span id={nameId} className="text-label-sm text-text">
          {/* A name in another script keeps its own order. */}
          <bdi>{name}</bdi>
        </span>
        <Crossfade as="div" resize swapKey={status}>
          <div className="pt-1">
            <span
              className={cn(
                'block text-body-xs leading-[15px]',
                failed ? 'text-danger' : 'text-text-muted',
              )}
            >
              <bdi ref={failed ? errorLine : undefined}>{line}</bdi>
            </span>
            {uploading ? (
              <ProgressBar value={share} aria-labelledby={nameId} className="mt-1 *:h-1.5" />
            ) : null}
          </div>
        </Crossfade>
      </div>
      <Presence present={status === 'done'}>
        <span className={cn(slot, 'w-4.5')} style={gap} role="img" aria-label={doneLabel}>
          <CircleCheck
            aria-hidden
            className="size-4.5 shrink-0 text-success forced-colors:text-[CanvasText]"
          />
        </span>
      </Presence>
      <Presence present={second}>
        <span ref={secondSlot} className={cn(slot, 'w-8')} style={gap}>
          <IconButton
            variant="ghost"
            className={cn(action)}
            disabled={disabled}
            aria-label={removeLabel(name)}
            onClick={onRemove}
          >
            <Trash2 />
          </IconButton>
        </span>
      </Presence>
      <Presence present={Boolean(primary)}>
        <span className={cn(slot, 'w-8')} style={gap}>
          <IconButton
            ref={primaryButton}
            data-file-action=""
            variant="ghost"
            className={cn(action)}
            disabled={disabled}
            aria-label={primary ? primary.label : ''}
            onClick={press}
          >
            {primary ? primary.icon : null}
          </IconButton>
        </span>
      </Presence>
      {alone ? (
        <span role="status" className="sr-only">
          {said}
        </span>
      ) : null}
    </Box>
  );
}
