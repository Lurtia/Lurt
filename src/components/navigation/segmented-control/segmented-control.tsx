'use client';

import { useDirection } from '@base-ui/react/direction-provider';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import {
  Children,
  createContext,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';
import {
  easeLabel,
  enterSegment,
  leaveSegment,
  type GroupState,
  type Label,
} from './segment-motion';
import { useSegmentPill } from './use-segment-pill';

/** Segments are 24, 32 or 40px high. */
export type SegmentedControlSize = 'sm' | 'md' | 'lg';

const SegmentedContext = createContext<{
  size: SegmentedControlSize;
  fullWidth: boolean;
  /** The sliding pill is there to show the selection. */
  sliding: boolean;
  group: GroupState;
}>({ size: 'md', fullWidth: false, sliding: false, group: { started: false, empty: false } });

export interface SegmentedControlProps extends Omit<RadioGroup.Props<string>, 'className' | 'ref'> {
  /** The element of the track. */
  ref?: Ref<HTMLDivElement>;
  /** Added to the track's classes. */
  className?: string;
  /** @default 'md' */
  size?: SegmentedControlSize;
  /**
   * Fills its container and shares the width between the segments.
   * @default false
   */
  fullWidth?: boolean;
}

/**
 * One of a few options, always selected: give it `value` or `defaultValue`, and
 * name it with `aria-label` or `aria-labelledby`. Arrows, Home and End select.
 * Right to left, wrap the app in Base UI's `DirectionProvider` so that the
 * arrows follow.
 */
export function SegmentedControl({
  ref: forwardedRef,
  className,
  size = 'md',
  fullWidth = false,
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  children,
  ...props
}: SegmentedControlProps) {
  // Held here rather than by Base UI, so that a form reset can bring it back.
  const [uncontrolled, setUncontrolled] = useState(() => defaultValue);
  // A reset goes back to the default of the last render, as native radios do.
  const latest = useRef(defaultValue);
  useLayoutEffect(() => {
    latest.current = defaultValue;
  });
  const controlled = value !== undefined;
  // null, not undefined: nothing selected is still a value the group is given.
  const selected = (controlled ? value : (uncontrolled ?? null)) as string;

  const ref = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!, []);

  const [group] = useState<GroupState>(() => ({ started: false, empty: false }));
  const { pillRef, measured: sliding, hidden } = useSegmentPill(ref, group);
  // After the segments that are there from the start have mounted.
  useEffect(() => {
    group.started = true;
  }, [group]);

  // A first selection made after mounting fades its pill in.
  const [startedEmpty, setStartedEmpty] = useState(false);
  useLayoutEffect(() => {
    setStartedEmpty(!ref.current?.querySelector('[data-checked]'));
  }, []);

  // The inputs reset themselves with their form; the selection has to follow.
  useEffect(() => {
    const root = ref.current?.getRootNode();
    if (!root) return;
    const onReset = (event: Event) => {
      // Later: a listener may still cancel, and the inputs reset after this.
      setTimeout(() => {
        if (event.defaultPrevented) return;
        const inputs = [...(ref.current?.querySelectorAll('input') ?? [])].filter(
          (input) => input.form === event.target,
        );
        if (inputs.length === 0) return;
        if (!controlled) flushSync(() => setUncontrolled(() => latest.current));
        // The reset unchecks them even where the value stays.
        for (const input of inputs) {
          input.checked = input.previousElementSibling?.getAttribute('aria-checked') === 'true';
        }
      });
    };
    root.addEventListener('reset', onReset, true);
    return () => root.removeEventListener('reset', onReset, true);
  }, [ref, controlled]);

  // Base UI moves with the arrows only.
  const handleKeyDown = (event: Parameters<NonNullable<typeof onKeyDown>>[0]) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || (event.key !== 'Home' && event.key !== 'End')) return;
    if (hasModifier(event)) return;
    const radios = event.currentTarget.querySelectorAll<HTMLElement>('[role=radio]:enabled');
    const next = radios[event.key === 'Home' ? 0 : radios.length - 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  };

  // Changes an attribute when the direction does, which has the pill measured again.
  const direction = useDirection();

  return (
    <SegmentedContext.Provider value={{ size, fullWidth, sliding, group }}>
      <RadioGroup
        data-direction={direction}
        {...props}
        ref={ref}
        value={selected}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (!details.isCanceled) setUncontrolled(next);
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          // The indicator sits between the hover fills and the labels. 24px is a
          // pill around one row, and stays a shape when the segments wrap.
          'relative isolate flex min-w-0 flex-wrap gap-0.5 rounded-control-lg bg-row p-1 empty:hidden',
          // Its edge, where the fill is that of what it lies on.
          'shadow-[inset_0_0_0_1px_var(--lurt-row-edge)]',
          // The browser points its "required" bubble at a hidden input: from the
          // bottom edge it opens under the control, not over the choices.
          '[&>input]:bottom-0',
          'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
          fullWidth ? 'w-full' : 'w-max max-w-full',
          className,
        )}
      >
        {sliding ? (
          <span
            ref={pillRef}
            aria-hidden
            className={cn(
              // Placed by useSegmentPill; only the fade is a transition.
              'absolute top-0 left-0 -z-10 rounded-control-md bg-accent',
              'motion-fade data-hidden:opacity-0',
              // Under reduced motion and in forced colours the segments show it.
              'motion-reduce:hidden forced-colors:hidden',
              startedEmpty && 'starting:opacity-0',
            )}
            data-hidden={hidden || undefined}
          />
        ) : null}
        {children}
      </RadioGroup>
    </SegmentedContext.Provider>
  );
}

const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

const sizes: Record<SegmentedControlSize, string> = {
  sm: 'min-h-6 text-label-sm',
  md: 'min-h-8 text-label-md',
  lg: 'min-h-10 text-label-lg',
};

export interface SegmentProps extends Omit<Radio.Root.Props<string>, 'className' | 'ref'> {
  /** The element of the segment, a button. */
  ref?: Ref<HTMLButtonElement>;
  /** Added to the segment's classes. */
  className?: string;
  /** A 16px icon before the label. A segment with no label needs `aria-label`. */
  icon?: ReactNode;
}

/** An option of a `SegmentedControl`; `value` is what selecting it sets. */
export function Segment({ ref: forwardedRef, className, icon, children, ...props }: SegmentProps) {
  const { size, fullWidth, sliding, group } = useContext(SegmentedContext);

  // Bare text in a flex button cannot get narrower than its longest word, so a
  // text label gets a box that can. Anything else is left as the caller built it.
  const parts = Children.toArray(children);
  const isText = parts.length > 0 && parts.every((part) => typeof part !== 'object');

  const ref = useRef<HTMLElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current as HTMLButtonElement, []);
  // Before the effect below, so that a new segment is measured before it starts
  // to grow.
  const label = useRef<Label | undefined>(undefined);
  useLayoutEffect(() => {
    if (ref.current) label.current = easeLabel(ref.current, label.current);
  });

  // Joining and leaving are animated. Removed while focused, focus goes on to
  // the group's tab stop, not the page.
  const joined = useRef(false);
  const copy = useRef<HTMLElement | undefined>(undefined);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Strict Mode mounts twice: drop the copy made in between.
    copy.current?.remove();
    if (!joined.current && group.started) enterSegment(element, group);
    joined.current = true;
    return () => {
      copy.current = leaveSegment(element);
      if (element !== element.ownerDocument.activeElement) return;
      const radios = element.closest('[role=radiogroup]');
      setTimeout(() => {
        if (element.isConnected) return;
        radios?.querySelector<HTMLElement>('[role=radio][tabindex="0"]')?.focus();
      });
    };
  }, [group]);

  return (
    <Radio.Root
      {...props}
      ref={ref}
      nativeButton
      render={<button type="button" />}
      data-segment={String(props.value)}
      className={cn(
        'relative flex max-w-full cursor-pointer items-center justify-center gap-1.5 rounded-control-md touch-target',
        'px-4 py-1 text-center wrap-break-word text-text-muted outline-hidden select-none',
        'motion-indicated focus-visible:shadow-focus-accent',
        // Clips the label while the segment changes width.
        'data-moving:overflow-clip',
        // The track is a tinted fill, where surface-hover does not show.
        'before:absolute before:inset-0 before:-z-20 before:rounded-control-md before:motion-state',
        'not-data-disabled:hover:before:bg-row-hover',
        'not-data-disabled:not-data-checked:hover:text-text',
        'data-checked:text-on-accent data-disabled:cursor-not-allowed',
        'data-disabled:not-data-checked:text-disabled-text',
        // Its own fill until the pill is measured (as on the server), and in
        // place of it under reduced motion, where the two fills cross-fade.
        !sliding && 'data-checked:bg-accent',
        'motion-reduce:data-checked:bg-accent',
        // Forced colours drop fills and the focus shadow, and turn the hidden
        // outline into one around every segment.
        'forced-colors:outline-0 forced-colors:focus-visible:outline-2',
        'forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-solid',
        'forced-colors:focus-visible:outline-[Highlight]',
        // The unadjusted segment would keep its shadows.
        'forced-colors:focus-visible:shadow-none forced-colors:data-checked:forced-color-adjust-none',
        'forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText]',
        'forced-colors:data-checked:data-disabled:bg-[GrayText]',
        'forced-colors:data-disabled:not-data-checked:text-[GrayText]',
        sizes[size],
        // Hugging segments move to a new row before they shrink. Full width
        // shares instead, and must not squeeze a segment below its longest word.
        fullWidth ? 'flex-1' : 'min-w-0',
        className,
      )}
    >
      {icon ? (
        <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      {isText ? <span className="min-w-0">{children}</span> : children}
    </Radio.Root>
  );
}
