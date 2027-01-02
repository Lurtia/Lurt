'use client';

import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { SearchInput } from '../../forms/search-input/search-input';
import { CrossFade } from '../internal/cross-fade';
import { defaultEmojis, type Emoji } from './emojis';
import { search } from './search';

/** What an `EmojiPicker` says. Each one given replaces the English one. */
export interface EmojiPickerLabels {
  /** Names the search field. */
  search: string;
  placeholder: string;
  /** Names the grid of emoji. */
  grid: string;
  /** Shown when the search finds none. */
  emptyMessage: string;
  /** Said to a screen reader as the search changes what is found. */
  found: (count: number) => string;
}

const english: EmojiPickerLabels = {
  search: 'Search emoji',
  placeholder: 'Search or paste',
  grid: 'Emoji',
  emptyMessage: 'No emoji found',
  found: (count) => (count === 1 ? '1 emoji found' : `${count} emoji found`),
};

export interface EmojiPickerProps extends Omit<ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** Called with the emoji that is picked. */
  onSelect?: (emoji: string) => void;
  /**
   * The emoji to choose from, in the order they are shown.
   * @default a set of 63 common ones
   */
  emojis?: readonly Emoji[];
  /** Replaces what the picker says, such as in another language. */
  labels?: Partial<EmojiPickerLabels>;
}

const columns = 7;

/** The place in a grid of `count` that a key moves to from `index`; none for other keys. */
function moved(key: string, ctrl: boolean, index: number, count: number) {
  const rowStart = index - (index % columns);
  switch (key) {
    case 'ArrowLeft':
      return Math.max(index - 1, 0);
    case 'ArrowRight':
      return Math.min(index + 1, count - 1);
    case 'ArrowUp':
      return index - columns;
    case 'ArrowDown':
      // To the last one where the row below is short of this column.
      if (rowStart + columns >= count) return index;
      return Math.min(index + columns, count - 1);
    case 'Home':
      return ctrl ? 0 : rowStart;
    case 'End':
      return ctrl ? count - 1 : Math.min(rowStart + columns, count) - 1;
    default:
      return undefined;
  }
}

/**
 * A grid of emoji under a field that searches them, or takes any other emoji
 * typed or pasted into it. It keeps its size whatever it finds. Put it in a
 * `Popover` to open it from a button.
 */
export function EmojiPicker({
  onSelect,
  emojis = defaultEmojis,
  labels,
  className,
  ...props
}: EmojiPickerProps) {
  const text = { ...english, ...labels };
  const [query, setQuery] = useState('');
  const found = search(emojis, query);
  const key = found.map((entry) => entry.emoji).join(' ');
  // The one the Tab key stops at, which the arrows move; the first after a search.
  const [stop, setStop] = useState({ key, index: 0 });
  const active = stop.key === key ? stop.index : 0;
  const input = useRef<HTMLInputElement>(null);

  // In the newest grid: one that is fading out is inert.
  const focusAt = (from: Element, index: number) =>
    from
      .closest('[data-slot=emoji-picker]')
      ?.querySelectorAll<HTMLButtonElement>('[data-emoji-grid]:not([inert] *) button')
      [index]?.focus();

  const rows: (readonly Emoji[])[] = [];
  for (let start = 0; start < found.length; start += columns) {
    rows.push(found.slice(start, start + columns));
  }

  const onGridKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey) return;
    let { key: pressed } = event;
    if (getComputedStyle(event.currentTarget).direction === 'rtl') {
      if (pressed === 'ArrowLeft') pressed = 'ArrowRight';
      else if (pressed === 'ArrowRight') pressed = 'ArrowLeft';
    }
    const next = moved(pressed, event.ctrlKey, active, found.length);
    if (next === undefined) return;
    event.preventDefault();
    // Above the first row is the search field.
    if (next < 0) input.current?.focus();
    else focusAt(event.currentTarget, next);
  };

  return (
    <div
      {...props}
      data-slot="emoji-picker"
      className={cn('flex w-66 max-w-full flex-col gap-2', className)}
    >
      <SearchInput
        ref={input}
        variant="filled"
        aria-label={text.search}
        placeholder={text.placeholder}
        autoComplete="off"
        value={query}
        onValueChange={setQuery}
        onKeyDown={(event) => {
          // Safari ends a composition before its last key, which says only 229.
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            focusAt(event.currentTarget, active);
          } else if (event.key === 'Enter') {
            // Not a form around the picker.
            event.preventDefault();
            if (query.trim() && found[0]) onSelect?.(found[0].emoji);
          }
        }}
      />
      <CrossFade id={key} resize={false} className="h-50">
        <div className="h-50 overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin]">
          {found.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-text-muted">{text.emptyMessage}</p>
          ) : (
            <div
              role="grid"
              aria-label={text.grid}
              data-emoji-grid=""
              className="flex flex-col gap-0.5"
              onKeyDown={onGridKey}
            >
              {rows.map((row, at) => (
                <div role="row" key={at} className="grid grid-cols-7 justify-items-center">
                  {row.map((entry, column) => {
                    const index = at * columns + column;
                    return (
                      <div role="gridcell" key={entry.emoji} className="pointer-coarse:w-full">
                        <button
                          type="button"
                          tabIndex={index === active ? 0 : -1}
                          aria-label={entry.name}
                          onFocus={() => setStop({ key, index })}
                          onClick={() => onSelect?.(entry.emoji)}
                          className={cn(
                            // The margin keeps the focus ring in sight when a key scrolls to it.
                            'flex size-8.5 scroll-m-1 cursor-pointer items-center justify-center rounded-control',
                            'pointer-coarse:h-11 pointer-coarse:w-full',
                            'text-[20px] leading-none motion-state',
                            'hover:bg-surface-hover active:bg-surface-pressed',
                            'outline-hidden focus-visible:shadow-focus-accent',
                          )}
                        >
                          {entry.emoji}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </CrossFade>
      <span role="status" className="sr-only">
        {query.trim() ? text.found(found.length) : ''}
      </span>
    </div>
  );
}
