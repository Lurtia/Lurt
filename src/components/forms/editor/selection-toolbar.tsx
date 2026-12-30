'use client';

// The toolbar of `toolbar="selection"`: the same buttons beside the selected
// text. Focus stays in the text; Alt+F10 goes to the buttons, Escape comes back.

import { Popover as BasePopover } from '@base-ui/react/popover';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { EditorToolbar } from './toolbar';

export interface TextRange {
  from: number;
  to: number;
}

/** Where a character, or the caret, is in the viewport. */
interface CharacterBox {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * The box of a selection, from those of its two ends: the whole width of the text
 * once it spans lines. Kept inside `box`, as far as the text has scrolled.
 */
export function selectionRect(first: CharacterBox, last: CharacterBox, box: DOMRect) {
  const oneLine = Math.abs(first.top - last.top) < (first.bottom - first.top) / 2;
  const left = oneLine ? Math.min(first.left, last.right) : box.left;
  const right = oneLine ? Math.max(first.left, last.right) : box.right;
  const inside = (y: number) => Math.min(Math.max(y, box.top), box.bottom);
  const top = inside(first.top);
  return new DOMRect(left, top, right - left, inside(last.bottom) - top);
}

/**
 * When the toolbar of the selection is there. `text` goes on the box around the
 * text, and `range` on what is returned is what the toolbar stands by.
 */
export function useSelectionToolbar({
  enabled,
  range,
  focusText,
}: {
  enabled: boolean;
  range: TextRange | null;
  focusText: () => void;
}) {
  const text = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  // While a selection is being drawn with the pointer, the toolbar keeps out of
  // its way.
  const [pressing, setPressing] = useState(false);
  // The selection Escape put the toolbar away for.
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(0);
  // Alt+F10 on a toolbar that was put away: focus it once it is back.
  const wanted = useRef(false);

  const selected = range && range.from !== range.to ? `${range.from}:${range.to}` : null;
  if (dismissed !== null && dismissed !== selected) setDismissed(null);
  const open = enabled && focused && !pressing && selected !== null && selected !== dismissed;

  // A toolbar on its way out stays where it was.
  const [shown, setShown] = useState<TextRange>({ from: 0, to: 0 });
  if (open && (shown.from !== range!.from || shown.to !== range!.to)) setShown(range!);

  const focusToolbar = () => {
    const tools = popup.current;
    const tool =
      tools?.querySelector<HTMLElement>('[data-tool][tabindex="0"]') ??
      tools?.querySelector<HTMLElement>('[data-tool]');
    // Safari shows no ring for focus moved by a script out of a text field.
    tool?.focus({ focusVisible: true } as FocusOptions);
    return Boolean(tool);
  };

  useEffect(() => {
    if (!pressing) return;
    let later: ReturnType<typeof setTimeout>;
    // After the browser has set the selection the release leaves.
    const release = () => {
      later = setTimeout(() => setPressing(false));
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      clearTimeout(later);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, [pressing]);

  const within = (target: EventTarget | null) =>
    target instanceof Node &&
    Boolean(popup.current?.contains(target) || text.current?.contains(target));

  return {
    open,
    range: shown,
    scrolled,
    popup,
    focusText,
    /** Spread on the box around the text. */
    text: {
      ref: text,
      onFocus: () => setFocused(true),
      onBlur: (event: FocusEvent) => {
        if (!within(event.relatedTarget)) setFocused(false);
      },
      onPointerDown: (event: PointerEvent) => {
        if (enabled && event.button === 0) setPressing(true);
      },
      onScrollCapture: () => {
        if (open) setScrolled((times) => times + 1);
      },
      // Before the editor: it has keys of its own for Escape.
      onKeyDownCapture: (event: KeyboardEvent) => {
        if (!enabled || selected === null) return;
        if (event.key === 'F10' && event.altKey) {
          event.preventDefault();
          setDismissed(null);
          if (!focusToolbar()) wanted.current = true;
        } else if (event.key === 'Escape' && open) {
          // It closes this alone, not a dialog around the editor too.
          event.preventDefault();
          event.stopPropagation();
          setDismissed(selected);
        }
      },
    },
    onPopupMount: (element: HTMLDivElement | null) => {
      popup.current = element;
      if (element && wanted.current) {
        wanted.current = false;
        // Once its buttons are in and the popup is placed.
        requestAnimationFrame(focusToolbar);
      }
    },
    onPopupBlur: (event: FocusEvent) => {
      if (!within(event.relatedTarget)) setFocused(false);
    },
  };
}

export function SelectionToolbar({
  toolbar,
  rect,
  context,
  label,
  groups,
  controls,
}: {
  toolbar: ReturnType<typeof useSelectionToolbar>;
  /** The box of the selection, in the viewport. A new function moves the toolbar. */
  rect: () => DOMRect;
  /** The element the selection is in: the toolbar follows it as it scrolls. */
  context: RefObject<HTMLElement | null>;
} & Pick<ComponentProps<typeof EditorToolbar>, 'label' | 'groups' | 'controls'>) {
  const anchor = useMemo(
    () => ({
      getBoundingClientRect: rect,
      get contextElement() {
        return context.current ?? undefined;
      },
    }),
    [rect, context],
  );
  const { open, focusText, onPopupMount, onPopupBlur } = toolbar;
  // A finger's own menu and its handles take the space above the selection.
  const touch =
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  return (
    <BasePopover.Root open={open} modal={false}>
      <BasePopover.Portal>
        <BasePopover.Positioner
          anchor={anchor}
          side={touch ? 'bottom' : 'top'}
          sideOffset={touch ? 24 : 8}
          collisionPadding={8}
          // The selection scrolled out of sight: the buttons stay out of the way.
          className="z-modal data-anchor-hidden:pointer-events-none"
        >
          <BasePopover.Popup
            ref={onPopupMount}
            initialFocus={false}
            finalFocus={false}
            // Not a dialog: the toolbar inside is what there is to find.
            role="presentation"
            data-editor-bubble=""
            // A press between the buttons leaves the selection alone.
            onMouseDown={(event) => event.preventDefault()}
            onBlur={onPopupBlur}
            onKeyDownCapture={(event) => {
              if (event.key !== 'Escape' && event.key !== 'Tab') return;
              event.preventDefault();
              event.stopPropagation();
              focusText();
            }}
            className={cn(
              'max-w-(--available-width) origin-(--transform-origin) rounded-control-md bg-surface-raised p-1',
              'text-text shadow-soft-5 outline-hidden motion-pop in-data-anchor-hidden:opacity-0',
              'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
            )}
          >
            <EditorToolbar label={label} groups={groups} controls={controls} />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
