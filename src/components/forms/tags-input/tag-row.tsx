'use client';

// The row of a field whose picks are removable tags ahead of its input, shared by
// TagsInput and Combobox: tags that leave and wrap, the keys that walk them and
// what a screen reader hears of them.

import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { useListEntries } from '../../data/internal/list-motion';
import { useWrapMotion } from '../../data/tag/use-wrap-motion';
import { useWrapped } from './use-wrapped';

const tagButtons = (control: HTMLElement) => [
  ...control.querySelectorAll<HTMLButtonElement>(
    ':scope > [data-tag-value]:not([data-leaving]) button',
  ),
];

const isRtl = (element: Element) => getComputedStyle(element).direction === 'rtl';

/**
 * Keeps the removed tags of `elements` until they have left, sets `data-wrapped`
 * on the row and animates it. The row also renders `TagRowItems` and a
 * `<BeforeUpdate take={measure} />` ahead of them.
 */
export function useTagRow(control: RefObject<HTMLDivElement | null>, elements: ReactElement[]) {
  const { entries, remove } = useListEntries(elements);
  // Before the motion, so that it sees the layout the row ends up with.
  useWrapped(control);
  const measure = useWrapMotion(control, (key, gone) => {
    if (gone) remove(key);
  });
  // One Tab stop: the arrows reach the tags from the input.
  useLayoutEffect(() => {
    for (const button of tagButtons(control.current!)) button.tabIndex = -1;
  });
  return { entries, measure };
}

export function TagRowItems({ entries }: { entries: ReturnType<typeof useTagRow>['entries'] }) {
  return entries.map((entry) => (
    <div
      key={entry.key}
      data-tag-item=""
      data-tag-key={entry.key}
      data-tag-value=""
      data-leaving={entry.exiting ? '' : undefined}
      data-exiting={entry.exiting ? '' : undefined}
      aria-hidden={entry.exiting || undefined}
      className="flex max-w-full min-w-0"
    >
      {entry.element}
    </div>
  ));
}

/**
 * The end of the row, with the input. It is as wide as `sizer`, so that the
 * input moves to a new line when its text does not fit the last one. `leading`
 * stands before the text and moves with it.
 */
export function TagRowField({
  className,
  sizer,
  sizerClassName,
  leading,
  children,
}: {
  className?: string;
  sizer: ReactNode;
  sizerClassName?: string | undefined;
  /** Give it, or nothing, always or never: the input would mount again. */
  leading?: ReactNode;
  children: ReactNode;
}) {
  const stack = 'grid grid-cols-[minmax(0,1fr)]';
  const text = (
    <>
      <span
        aria-hidden
        data-tags-sizer=""
        className={cn(
          'invisible col-start-1 row-start-1 w-max overflow-hidden whitespace-pre',
          sizerClassName,
        )}
      >
        {sizer}
      </span>
      {children}
    </>
  );
  return (
    <div
      data-tag-item=""
      data-tag-key="input"
      data-tags-field=""
      className={cn(
        'max-w-full min-w-1 flex-auto overflow-clip',
        leading === undefined ? stack : 'flex',
        className,
      )}
    >
      {leading === undefined ? (
        text
      ) : (
        <>
          {leading}
          <div className={cn(stack, 'min-w-0 flex-1')}>{text}</div>
        </>
      )}
    </div>
  );
}

/**
 * Takes the caret at the start of the input to the last tag. Call it on a key of
 * the input; `true` once it has gone there.
 */
export function stepToTags(event: KeyboardEvent<HTMLInputElement>, control: HTMLElement) {
  const field = event.currentTarget;
  if (event.key !== (isRtl(control) ? 'ArrowRight' : 'ArrowLeft') || event.shiftKey) return false;
  // Some types, such as email, have no caret to ask about.
  const atStart = field.value === '' || (field.selectionStart === 0 && !field.selectionEnd);
  const button = tagButtons(control).at(-1);
  if (!atStart || !button) return false;
  event.preventDefault();
  button.focus();
  return true;
}

/** Keys on the X of a tag; `remove` gets the `data-value` of the tag. */
export function handleTagKeys(
  event: KeyboardEvent<HTMLDivElement>,
  input: HTMLInputElement | null,
  remove: (value: string) => void,
) {
  const buttons = tagButtons(event.currentTarget);
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  const [back, forward] = isRtl(event.currentTarget)
    ? ['ArrowRight', 'ArrowLeft']
    : ['ArrowLeft', 'ArrowRight'];
  let next: HTMLElement | null | undefined;
  if (event.key === back) next = buttons[index - 1];
  else if (event.key === forward) next = buttons[index + 1] ?? input;
  else if (event.key === 'Home') next = buttons[0];
  else if (event.key === 'End' || event.key === 'Escape') next = input;
  else if (event.key === 'Backspace' || event.key === 'Delete') {
    const item = buttons[index]!.closest<HTMLElement>('[data-slot="tag"]')!;
    if (!event.repeat) remove(item.dataset.value!);
  } else return;
  event.preventDefault();
  // Escape stops here: a dialog around the field stays open.
  event.stopPropagation();
  next?.focus();
}

/** A press on the padding or a tag belongs to the input, and focus stays there. */
export function pressTagRow(event: MouseEvent<HTMLDivElement>, input: HTMLInputElement | null) {
  const target = event.target as Element;
  if (event.button !== 0 || !event.currentTarget.contains(target)) return;
  if (target === input) return;
  event.preventDefault();
  if (!target.closest('button')) input?.focus();
}

/**
 * Says which tags were added or removed, once the change that was asked for has
 * happened, which a parent may do later, or never. Returns the text for a status
 * region and `request`, to call with the values asked for, or with nothing where
 * they are not known yet.
 */
export function useTagAnnouncement(
  values: readonly string[],
  addedMessage: (labels: string[]) => string,
  removedMessage: (labels: string[]) => string,
  labelOf: (value: string) => string = (value) => value,
) {
  const [announcement, setAnnouncement] = useState('');
  const requested = useRef<string | null>(null);
  const previous = useRef(values);

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = values;
    const came = values.filter((value) => !before.includes(value));
    const went = before.filter((value) => !values.includes(value));
    const expected = requested.current;
    if (expected === '*' ? !came.length && !went.length : expected !== JSON.stringify(values)) {
      return;
    }
    requested.current = null;
    if (came.length) setAnnouncement(addedMessage(came.map(labelOf)));
    else if (went.length) setAnnouncement(removedMessage(went.map(labelOf)));
  });

  const request = (next?: readonly string[]) => {
    requested.current = next ? JSON.stringify(next) : '*';
  };

  return [announcement, request] as const;
}
