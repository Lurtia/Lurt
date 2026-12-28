'use client';

import {
  useCallback,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefCallback,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { useListEntries } from '../internal/list-motion';
import { TagGroupContext, type TagState } from './tag-group-context';
import { useWrapMotion } from './use-wrap-motion';

/** The props of the row's element. `role` is `list` unless given. */
export type TagGroupProps = ComponentProps<'div'>;

function Item({
  itemKey,
  report,
  revision,
  children,
  ...props
}: ComponentProps<'div'> & {
  itemKey: string;
  report: (key: string, state: TagState) => void;
  revision: number;
}) {
  const own = useCallback((state: TagState) => report(itemKey, state), [report, itemKey]);
  return (
    <div {...props} data-tag-item="" data-tag-key={itemKey}>
      <TagGroupContext.Provider value={{ report: own, revision }}>
        {children}
      </TagGroupContext.Provider>
    </div>
  );
}

/**
 * A wrapping row of tags or choice chips. One that is added fades in, one that is
 * removed from `children` (or closed) fades out, and the others glide to their
 * new places, also when a change of size moves them to another line. Focus on a
 * removed tag moves to the next one, or the previous one.
 *
 * Each child needs a `key`; text outside an element is left out. It is a list:
 * name it with `aria-label`, or give it another `role`.
 */
export function TagGroup({ className, children, role = 'list', ref, ...props }: TagGroupProps) {
  const { entries, remove } = useListEntries(children);
  const [states, setStates] = useState<Record<string, TagState>>({});

  const report = useCallback((key: string, state: TagState) => {
    setStates((all) => (state === (all[key] ?? 'shown') ? all : { ...all, [key]: state }));
  }, []);

  // A key that is removed and comes back before it has left starts over.
  const [revisions, setRevisions] = useState<{ exiting: string[]; count: Record<string, number> }>({
    exiting: [],
    count: {},
  });
  const exiting = entries.filter((entry) => entry.exiting).map((entry) => entry.key);
  if (exiting.join('\n') !== revisions.exiting.join('\n')) {
    const count = { ...revisions.count };
    for (const key of revisions.exiting) {
      if (entries.some((entry) => entry.key === key && !entry.exiting)) {
        count[key] = (count[key] ?? 0) + 1;
      }
    }
    setRevisions({ exiting, count });
  }

  const box = useRef<HTMLDivElement>(null);
  const measure = useWrapMotion(box, (key, removed) => {
    if (removed) {
      remove(key);
      setStates(({ [key]: _, ...rest }) => rest);
    } else {
      report(key, 'gone');
    }
  });

  const setRefs = useCallback<RefCallback<HTMLDivElement>>(
    (element) => {
      box.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );

  return (
    <div
      {...props}
      ref={setRefs}
      role={role}
      // Lines keep to the top while the height eases.
      className={cn('relative flex flex-wrap content-start items-center gap-1.5', className)}
    >
      <BeforeUpdate take={measure} />
      {entries.map((entry) => {
        const state = states[entry.key];
        const leaving = entry.exiting || state === 'leaving';
        return (
          <Item
            key={entry.key}
            itemKey={entry.key}
            report={report}
            revision={revisions.count[entry.key] ?? 0}
            role={role === 'list' ? 'listitem' : undefined}
            aria-hidden={leaving || undefined}
            data-leaving={leaving ? '' : undefined}
            data-exiting={entry.exiting ? '' : undefined}
            data-gone={state === 'gone' ? '' : undefined}
            // `display` of its own would win over `hidden`.
            className={state === 'gone' ? undefined : 'flex max-w-full'}
            hidden={state === 'gone'}
          >
            {entry.element as ReactNode}
          </Item>
        );
      })}
    </div>
  );
}
