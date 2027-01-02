'use client';

import {
  createContext,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import {
  toEntries,
  useListExiting,
  useListKey,
  useListMotion,
} from '../../data/internal/list-motion';
import { FileRowContext, type FileRowEvent } from './file-row-context';

/** What a list says about the files a change was about. */
export interface FileMessages {
  /** @default (names) => `${names.join(', ')} added` */
  addedMessage?: (names: string[]) => string;
  /** @default (names) => `${names.join(', ')} removed` */
  removedMessage?: (names: string[]) => string;
  /** Said when uploads finish. @default (names) => `${names.join(', ')} uploaded` */
  uploadedMessage?: (names: string[]) => string;
  /** Said when uploads fail. @default (names) => `Upload failed: ${names.join(', ')}` */
  failedMessage?: (names: string[]) => string;
}

/** Besides these, takes every prop of a `<div>`, which is around the list. */
export interface FileRowListProps extends Omit<ComponentProps<'div'>, 'children'>, FileMessages {
  /** `FileRow`s, or components that render one, each with a `key`. */
  children?: ReactNode;
  /** The name of the list. @default 'Files' */
  'aria-label'?: string;
  /**
   * Where focus goes when the row that had it was the last one, such as the
   * button of the `Dropzone` above. @default the list itself
   */
  finalFocus?: RefObject<HTMLElement | null>;
}

const added = (names: string[]) => `${names.join(', ')} added`;
const removed = (names: string[]) => `${names.join(', ')} removed`;
const uploaded = (names: string[]) => `${names.join(', ')} uploaded`;
const failed = (names: string[]) => `Upload failed: ${names.join(', ')}`;

const rowsOf = (list: Element) => [
  ...list.querySelectorAll<HTMLElement>(':scope > [data-list-key]'),
];

/** The keys of the first and the last row that stay. */
const Ends = createContext<[first: string | undefined, last: string | undefined]>([
  undefined,
  undefined,
]);

/** Says where in the list its row is. */
function Place({
  started,
  report,
  children,
}: {
  started: RefObject<boolean>;
  report: (event: FileRowEvent, name: string) => void;
  children: ReactNode;
}) {
  const ends = useContext(Ends);
  const listKey = useListKey()!;
  const exiting = useListExiting();
  const first = listKey === ends[0];
  const last = listKey === ends[1];
  // A row on its way out keeps the corners it had.
  const [kept, setKept] = useState({ first, last });
  if (!exiting && (kept.first !== first || kept.last !== last)) setKept({ first, last });

  return (
    <FileRowContext.Provider
      value={{ listKey, ...(exiting ? kept : { first, last }), started, report }}
    >
      {children}
    </FileRowContext.Provider>
  );
}

/**
 * The rows of the files, 6px apart with the corners of one tile. A row unfolds
 * when it arrives and folds away when it goes, the list tells screen readers what
 * was added, removed, uploaded or failed, and a row that is removed with the
 * focus in it hands it to its neighbour. Keep the list mounted while it is empty.
 */
export function FileRowList({
  children,
  finalFocus,
  addedMessage = added,
  removedMessage = removed,
  uploadedMessage = uploaded,
  failedMessage = failed,
  'aria-label': label = 'Files',
  className,
  ref,
  ...props
}: FileRowListProps) {
  const started = useRef(false);
  useLayoutEffect(() => {
    started.current = true;
    return () => {
      started.current = false;
    };
  }, []);

  // Everything one change did is said at once.
  const [message, setMessage] = useState('');
  const queue = useRef<[FileRowEvent, string][]>([]);
  const say = useRef({
    added: addedMessage,
    removed: removedMessage,
    done: uploadedMessage,
    failed: failedMessage,
  });
  useLayoutEffect(() => {
    say.current = {
      added: addedMessage,
      removed: removedMessage,
      done: uploadedMessage,
      failed: failedMessage,
    };
  });
  const report = useCallback((event: FileRowEvent, name: string) => {
    if (queue.current.push([event, name]) > 1) return;
    queueMicrotask(() => {
      const events = queue.current.splice(0);
      const text = (['added', 'removed', 'done', 'failed'] as const)
        .map((kind) => {
          const names = events.filter(([other]) => other === kind).map(([, name]) => name);
          return names.length ? say.current[kind](names) : '';
        })
        .filter(Boolean)
        .join('. ');
      // The same words again are only read if the text changes.
      setMessage((current) => (current === text ? `${text}\u00a0` : text));
    });
  }, []);

  // The same elements for the same children, or the list motion would take every
  // render of this list for a change of its own.
  const wrapped = useMemo(
    () =>
      toEntries(children).map(({ key, element }) => (
        <Place key={key} started={started} report={report}>
          {element}
        </Place>
      )),
    [children, report],
  );
  // The keys the list motion gives these.
  const keys = toEntries(wrapped).map((entry) => entry.key);
  const list = useListMotion<HTMLUListElement>(wrapped);
  const count = keys.length;

  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const focused = useRef<{ element: HTMLElement; row: HTMLElement; at: number } | null>(null);
  const remember = () => {
    const rows = list.ref.current;
    const element = rows && (activeElementOf(rows) as HTMLElement | null);
    const row = element?.closest<HTMLElement>('[data-list-key]');
    focused.current =
      rows && element && row && row.parentElement === rows
        ? { element, row, at: rowsOf(rows).indexOf(row) }
        : null;
  };
  // After the motion of the list has marked the rows that are leaving.
  useLayoutEffect(() => {
    const had = focused.current;
    focused.current = null;
    const rows = list.ref.current;
    if (!had || !rows) return;
    const { element, row, at } = had;
    if (element.isConnected && !element.closest('[inert], [data-exiting]')) return;
    const all = rowsOf(rows);
    const stays = (other: HTMLElement) => !other.hasAttribute('data-exiting');
    const target = [
      row,
      // Without the row in its place, the one that follows has moved into it.
      ...all.slice(row.isConnected ? at + 1 : at),
      ...all.slice(0, at).reverse(),
    ]
      .filter((other): other is HTMLElement => Boolean(other?.isConnected && stays(other)))
      .map((other) => other.querySelector<HTMLElement>('[data-file-action]:not(:disabled)'))
      .find(Boolean);
    (target ?? finalFocus?.current ?? rows).focus();
  });

  return (
    <div
      {...props}
      ref={root}
      data-empty={count ? undefined : ''}
      className={cn('w-full', className)}
    >
      <BeforeUpdate take={remember} />
      <ul
        ref={list.ref}
        // Named and a list only while it has rows.
        role={count ? 'list' : undefined}
        aria-label={count ? label : undefined}
        tabIndex={-1}
        className="flex flex-col gap-1.5 rounded-lg outline-hidden focus-visible:shadow-focus-accent"
      >
        <Ends.Provider value={[keys[0], keys.at(-1)]}>{list.children}</Ends.Provider>
      </ul>
      <span role="status" className="sr-only">
        {message}
      </span>
    </div>
  );
}
