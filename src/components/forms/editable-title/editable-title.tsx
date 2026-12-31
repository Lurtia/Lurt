'use client';

import { useRender } from '@base-ui/react/use-render';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
} from 'react';

import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { headingVariants } from '../../typography/text/text-variants';
import type { HeadingLevel } from '../../typography/text/heading';
import { AutoHeight } from '../field/auto-height';
import { useFormReset } from '../select/use-form-reset';

export interface EditableTitleProps extends Omit<
  ComponentProps<'textarea'>,
  'children' | 'className' | 'defaultValue' | 'rows' | 'value'
> {
  /** The title, controlled. Set it in `onValueChange` at once, or the old one shows until you do. */
  value?: string;
  /**
   * The title to start with, uncontrolled.
   * @default ''
   */
  defaultValue?: string;
  /**
   * Called with a new title, trimmed, when an edit is saved: on Enter, on
   * leaving the field, and when it is removed from the page while being edited.
   * Never called with an empty title or with the one it already has.
   */
  onValueChange?: (value: string) => void;
  /**
   * The text style, which also picks the element: `h1` to `h6` for those levels
   * and `h1` for the display ones.
   * @default 'h1'
   */
  level?: HeadingLevel;
  /**
   * The element of the heading, such as `<h2 />` to fit the outline of the page
   * or `<div />` where the title is no heading.
   */
  render?: ReactElement<Record<string, unknown>>;
  /** Goes on the heading; other props go on the textarea. */
  className?: string;
  /**
   * The name of the field, for a screen reader.
   * @default 'Title'
   */
  'aria-label'?: string;
}

/** A title is one line of text, however many it takes to show it. */
const oneLine = (text: string) => text.replace(/[\r\n]+/g, ' ');

/** What the text and its copy that sizes it must share, or they wrap apart. */
const text = 'col-start-1 row-start-1 min-w-0 px-3.5 py-0.5 wrap-anywhere whitespace-pre-wrap';

/**
 * A title that is edited where it stands. Enter or leaving it saves, Escape puts
 * the old one back; either key leaves the focus on the heading.
 *
 * Give it a `key` of what it titles, so that an unsaved edit of one record is
 * never saved onto the next.
 */
export function EditableTitle({
  value,
  defaultValue = '',
  onValueChange,
  level = 'h1',
  render,
  className,
  placeholder,
  disabled,
  readOnly,
  tabIndex,
  ref,
  'aria-label': ariaLabel = 'Title',
  'aria-labelledby': labelledBy,
  onChange,
  onKeyDown,
  onBlur,
  ...props
}: EditableTitleProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  // What has been typed and not saved; null while nothing has.
  const [draft, setDraft] = useState<string | null>(null);
  // The same, at once: moving the focus blurs the field before React renders.
  const typed = useRef<string | null>(null);
  // Left by Enter or Escape: Tab goes on from the heading rather than back in.
  const [left, setLeft] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const edit = (next: string | null) => {
    typed.current = next;
    setDraft(next);
  };

  const commit = () => {
    const next = typed.current?.trim();
    edit(null);
    if (!next || next === current.trim() || disabled || readOnly) return;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  // For the field that goes while it is being edited, which may see no blur.
  const latest = useRef(commit);
  useLayoutEffect(() => {
    latest.current = commit;
  });
  useEffect(() => () => latest.current(), []);

  const forReset = useFormReset<HTMLTextAreaElement>(
    ref,
    useCallback(() => {
      typed.current = null;
      setDraft(null);
      setInner(defaultValue);
    }, [defaultValue]),
  );
  const setTextarea = useCallback(
    (element: HTMLTextAreaElement | null) => {
      textarea.current = element;
      forReset(element);
    },
    [forReset],
  );

  const shown = oneLine(draft ?? current);
  const locked = disabled || readOnly;

  const content = (
    <span
      data-slot="editable-title-field"
      className={cn(
        'block rounded-control-lg border-2 border-transparent motion-state',
        'forced-colors:border-[Canvas]',
        'focus-within:border-accent forced-colors:focus-within:border-[Highlight]',
        !locked && 'not-focus-within:hover:bg-surface-hover',
      )}
    >
      {/* Clipped, not hidden: the caret of a new line must not scroll the box. */}
      <AutoHeight className="overflow-clip">
        <span className="grid grid-cols-[minmax(0,1fr)]">
          <textarea
            {...props}
            ref={setTextarea}
            rows={1}
            value={shown}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            tabIndex={left ? -1 : tabIndex}
            aria-label={labelledBy ? undefined : ariaLabel}
            aria-labelledby={labelledBy}
            onChange={(event) => {
              onChange?.(event);
              if (!event.defaultPrevented) edit(oneLine(event.target.value));
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              // While an input method composes, its keys are its own.
              // Safari ends a composition before its last key, which says only 229.
              const composed = event.nativeEvent.isComposing || event.keyCode === 229;
              if (event.defaultPrevented || composed) return;
              if (event.key !== 'Enter' && event.key !== 'Escape') return;
              // A read-only title has no edit to take back: Escape leaves it as
              // in any other, and goes on to close what the title is in.
              if (!(event.key === 'Escape' && readOnly)) {
                event.preventDefault();
                event.stopPropagation();
              }
              if (event.key === 'Escape') edit(null);
              else commit();
              setLeft(true);
              heading.current?.focus();
            }}
            onBlur={(event) => {
              onBlur?.(event);
              // Another window: the edit goes on when the page gets the focus back.
              const element = event.currentTarget;
              if (!hasFocus(element)) commit();
            }}
            className={cn(
              text,
              'field-text-motion block size-full resize-none overflow-hidden rounded-control-md border-0 bg-transparent outline-none',
              'disabled:cursor-not-allowed disabled:text-disabled-text forced-colors:disabled:text-[GrayText]',
            )}
          />
          {/* Sizes the field to its text, in every browser. */}
          <span aria-hidden="true" className={cn(text, 'invisible')}>
            {/* The space of no width keeps a line under an empty title. */}
            {(shown || placeholder) ?? ''}
            {'\u200b'}
          </span>
        </span>
      </AutoHeight>
    </span>
  );

  return useRender({
    defaultTagName: level.startsWith('h') ? (level as 'h1') : 'h1',
    render,
    ref: heading,
    props: {
      className: cn(
        headingVariants({ level }),
        'block w-full rounded-control-lg outline-hidden focus-visible:shadow-focus-accent',
        className,
      ),
      // Not in the Tab order: only where the focus is left after an edit.
      tabIndex: -1,
      onKeyDown: (event: KeyboardEvent<HTMLHeadingElement>) => {
        if (event.key !== 'Enter' || event.target !== event.currentTarget || disabled) return;
        event.preventDefault();
        textarea.current?.focus();
      },
      onBlur: (event: FocusEvent<HTMLHeadingElement>) => {
        if (event.target === event.currentTarget) setLeft(false);
      },
      children: content,
    },
  });
}
