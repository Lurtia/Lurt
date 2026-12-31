'use client';

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { createFade } from '../../overlays/popover/popover-fade';
import { AutoHeight } from '../field/auto-height';
import { useAnnounceChange } from '../password-input/use-announce-change';
import { RadioGroup } from '../radio/radio-group';
import type { PanelProps } from './panel-context';
import { fromMinutes, isAllowed, outOfRange, toMinutes } from './time';
import { SlotFormat, TimeSlot } from './time-slot';

/** A slot by its time, or with more to say about it. */
export type TimeSlotOption =
  | string
  | {
      /** The time, as "HH:mm". */
      value: string;
      /** Shown, but cannot be picked: already booked, say. @default false */
      disabled?: boolean;
    };

const times = (content: Element) =>
  Array.from(content.querySelectorAll('[data-time-slot]'), (slot) => slot.textContent).join();

/** Every `step` minutes of the day that the range takes in. */
function everySlot(step: number, limits: PanelProps['limits']) {
  const slots: string[] = [];
  const size = Math.max(1, Math.round(step) || 1);
  for (let time = 0; time < 24 * 60; time += size) {
    if (!outOfRange(time, limits)) slots.push(fromMinutes(time));
  }
  return slots;
}

/** Times to choose one of, three to a row. */
export function TimeSlots({
  value,
  onChange,
  onCommit,
  limits,
  step,
  format,
  labels,
  disabled,
  readOnly,
  slots,
  children,
}: PanelProps & { slots: readonly TimeSlotOption[] | undefined; children: ReactNode }) {
  const list = (slots ?? everySlot(step, limits)).flatMap((slot) => {
    const option = typeof slot === 'string' ? { value: slot } : slot;
    const minutes = toMinutes(option.value);
    if (minutes === null) return [];
    const off = ('disabled' in option && option.disabled) || !isAllowed(minutes, limits);
    return [{ value: fromMinutes(minutes), disabled: off }];
  });

  // Times that run out under the reader, as when another day is asked for.
  const empty = list.length === 0 && !children;
  const emptyText = useRef<HTMLParagraphElement>(null);
  useAnnounceChange(String(empty), emptyText);

  // Another set of times cross-fades with the old one.
  const [fade] = useState(() => createFade(times));
  const content = useRef<HTMLDivElement | null>(null);
  const [attach] = useState(() => (element: HTMLDivElement | null) => {
    if (!element) return;
    content.current = element;
    return fade.attach(element, () => {});
  });
  const hadFocus = useRef(false);
  const take = () => {
    const box = content.current;
    hadFocus.current = Boolean(box?.contains(activeElementOf(box)));
    fade.take();
  };
  const key = list.map((slot) => slot.value).join();
  // The focused slot went with the old set: on to the chosen one, or the first.
  useLayoutEffect(() => {
    const slots = content.current;
    if (!hadFocus.current || !slots || slots.contains(activeElementOf(slots))) return;
    const next =
      slots.querySelector<HTMLElement>('[data-time-slot][data-checked]') ??
      slots.querySelector<HTMLElement>('[data-time-slot]:not([data-disabled])');
    next?.focus();
  }, [key]);

  // A long list opens with the chosen time in sight.
  useLayoutEffect(() => {
    const scroller = content.current?.parentElement;
    const chosen = content.current?.querySelector<HTMLElement>('[data-checked]');
    if (!scroller || !chosen || scroller.scrollHeight <= scroller.clientHeight) return;
    scroller.scrollTop = chosen.offsetTop - (scroller.clientHeight - chosen.offsetHeight) / 2;
  }, []);

  const commit = (target: EventTarget) => {
    const slot = (target as Element).closest('[data-time-slot]');
    if (slot && !slot.hasAttribute('data-disabled') && !readOnly) onCommit?.();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (event.key !== 'Enter' || !target.hasAttribute('data-time-slot')) return;
    event.preventDefault();
    target.click();
    commit(target);
  };

  return (
    <SlotFormat.Provider value={format}>
      {/* The room inside is for the focus rings, which a scroller would clip. */}
      <div className="-m-1">
        <AutoHeight>
          <div className="relative isolate max-h-78 overflow-y-auto overscroll-contain p-1">
            <BeforeUpdate take={take} />
            <div ref={attach}>
              {empty ? (
                <p ref={emptyText} className="py-2.5 text-center text-body-md text-text-muted">
                  {labels.noSlots}
                </p>
              ) : (
                <RadioGroup
                  aria-label={labels.slots}
                  value={value === null ? null : fromMinutes(value)}
                  onValueChange={(next) => onChange(toMinutes(next as string))}
                  disabled={disabled}
                  readOnly={readOnly}
                  className={cn('grid grid-cols-3 items-stretch gap-2')}
                  onClick={(event) => {
                    // A real click: the arrows choose with one of their own.
                    if (event.detail > 0) commit(event.target);
                  }}
                  onKeyDown={onKeyDown}
                  onKeyUp={(event) => {
                    if (event.key === ' ') commit(event.target);
                  }}
                >
                  {children ??
                    list.map((slot) => (
                      <TimeSlot key={slot.value} value={slot.value} disabled={slot.disabled} />
                    ))}
                </RadioGroup>
              )}
            </div>
          </div>
        </AutoHeight>
      </div>
    </SlotFormat.Provider>
  );
}
