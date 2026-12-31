'use client';

import { Radio } from '@base-ui/react/radio';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { Crossfade } from '../../feedback/shared/crossfade';
import { RadioGroup } from '../radio/radio-group';
import type { PanelProps } from './panel-context';
import { isAllowed, minuteList, nearestAllowed, startTime, toMinutes } from './time';
import { slotClass } from './time-slot';
import { typeDigit } from './type-digit';

type Part = 'hour' | 'minute';

const hourPage = 6;
const minutePage = 15;

/** The keys of a box that have a name; those that type a character have none. */
const boxKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'Backspace',
  'Delete',
]);

/** An hour box and a minute box to type in, with shortcuts below. */
export function TimeTyped({
  value,
  onChange,
  onCommit,
  limits,
  step,
  format,
  labels,
  disabled,
  readOnly,
  presets,
}: PanelProps & { presets: readonly string[] }) {
  const twelve = format.hourCycle === 'h12';
  const grid = minuteList(step, value === null ? [] : [value % 60]);
  const start = startTime(limits, grid);
  const shown = value ?? start;
  const hour = Math.floor(shown / 60);
  const minute = shown % 60;
  const half = Math.floor(hour / 12);

  // The time, ahead of `value` within one event.
  const at = useRef(value);
  useLayoutEffect(() => {
    at.current = value;
  });
  const [active, setActive] = useState<Part>('hour');
  const [buffer, setBuffer] = useState<{ part: Part; text: string } | null>(null);
  const pending = useRef(buffer);
  const hold = (next: { part: Part; text: string } | null) => {
    pending.current = next;
    setBuffer(next);
  };
  const inputs = useRef<Record<Part, HTMLInputElement | null>>({ hour: null, minute: null });

  const emit = (wanted: number) => {
    const next = nearestAllowed(wanted, limits, minuteList(step, [wanted % 60]));
    at.current = next;
    if (next !== value) onChange(next);
  };

  const range = (part: Part) => (part === 'minute' ? [0, 59] : twelve ? [1, 12] : [0, 23]);

  /** Sets one part to what is typed or picked for it. */
  const apply = (part: Part, number: number) => {
    const now = at.current;
    if (part === 'minute') {
      emit(Math.floor((now ?? start) / 60) * 60 + number);
    } else {
      const period = Math.floor((now ?? start) / 720);
      const next = twelve ? (number % 12) + period * 12 : number;
      // The minute starts at nought for a time that did not exist yet.
      emit(next * 60 + (now === null ? 0 : now % 60));
    }
  };

  const flush = (part: Part) => {
    const held = pending.current;
    if (held?.part !== part) return;
    hold(null);
    if (Number(held.text) >= range(part)[0]!) apply(part, Number(held.text));
  };

  const type = (part: Part, digit: string) => {
    const [min, max] = range(part) as [number, number];
    const held = pending.current?.part === part ? pending.current.text : '';
    const result = typeDigit(held, digit, min, max);
    if (!result.done) return hold({ part, text: result.buffer });
    hold(null);
    apply(part, result.value!);
    if (part === 'hour') inputs.current.minute?.focus();
  };

  /** The next or previous hour or minute that can be picked. */
  const nudge = (part: Part, direction: 1 | -1, by = 1) => {
    if (at.current === null) return emit(start);
    const now = at.current;
    if (part === 'hour') {
      for (let tried = 0; tried < 24; tried++) {
        const next = (Math.floor(now / 60) + direction * (by + tried) + 48) % 24;
        if (grid.some((m) => isAllowed(next * 60 + m, limits))) {
          return emit(next * 60 + (now % 60));
        }
      }
      return;
    }
    const steps = minuteList(step);
    if (direction < 0) steps.reverse();
    const base = Math.floor(now / 60) * 60;
    // Round the hour from the next minute on the step.
    const after = steps.findIndex((m) => (m - (now % 60)) * direction > 0);
    const first = (after < 0 ? 0 : after) + by - 1;
    for (let tried = 0; tried < steps.length; tried++) {
      const next = base + steps[(first + tried) % steps.length]!;
      if (isAllowed(next, limits)) return emit(next);
    }
  };

  const toEnd = (part: Part, last: boolean) => {
    const now = at.current ?? start;
    const list =
      part === 'hour'
        ? Array.from({ length: 24 }, (_, h) => h * 60 + (now % 60)).filter((time) =>
            grid.some((m) => isAllowed(time - (now % 60) + m, limits)),
          )
        : minuteList(step)
            .map((m) => Math.floor(now / 60) * 60 + m)
            .filter((time) => isAllowed(time, limits));
    const next = list.at(last ? -1 : 0);
    if (next !== undefined) emit(next);
  };

  const onKeyDown = (part: Part) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const other = part === 'hour' ? 'minute' : 'hour';
    if (key === 'Enter') {
      flush(part);
      if (onCommit) {
        event.preventDefault();
        onCommit();
      }
      return;
    }
    // Only what the box takes is kept from the browser: the keys it acts on, and
    // a character, which would otherwise be written into it. F5 and the like stay.
    if (!boxKeys.has(key) && [...key].length !== 1) return;
    event.preventDefault();
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === ':') {
      if ((key === 'ArrowLeft') === (part === 'minute')) inputs.current[other]?.focus();
      return;
    }
    if (readOnly) return;
    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'PageUp' || key === 'PageDown') {
      hold(null);
      const by = key.startsWith('Page')
        ? part === 'hour'
          ? hourPage
          : Math.max(1, Math.round(minutePage / Math.max(step, 1)))
        : 1;
      return nudge(part, key === 'ArrowUp' || key === 'PageUp' ? 1 : -1, by);
    }
    if (key === 'Home' || key === 'End') {
      hold(null);
      return toEnd(part, key === 'End');
    }
    if (key === 'Backspace' || key === 'Delete') {
      if (pending.current) return hold(null);
      at.current = null;
      if (value !== null) onChange(null);
      return;
    }
    const digit = format.digits(key);
    if (/^\d$/.test(digit)) return type(part, digit);
    if (twelve) {
      const period = ['a', 'p'].indexOf(key.toLowerCase());
      if (period >= 0) emit((Math.floor((at.current ?? start) / 60) % 12) * 60 + period * 720 + minute);
    }
  };

  // A virtual keyboard may send no key, only what the box then holds.
  const onInput = (part: Part, text: string) => (event: ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const raw = format.digits(event.target.value).replace(/\D/g, '');
    if (!raw) {
      hold(null);
      at.current = null;
      if (value !== null) onChange(null);
      return;
    }
    const before = format.digits(text).replace(/\D/g, '');
    const added = raw.length > before.length && raw.startsWith(before);
    if (!added) hold(null);
    for (const digit of added ? raw.slice(before.length) : raw) type(part, digit);
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const time = format.parse(event.clipboardData.getData('text'), half as 0 | 1);
    if (readOnly || time === null) return;
    hold(null);
    emit(time);
  };

  const box = (part: Part) => {
    const number = part === 'hour' ? (twelve ? hour % 12 || 12 : hour) : minute;
    const written = part === 'hour' ? format.hour(hour) : format.minute(minute);
    const text = buffer?.part === part ? buffer.text : value === null ? '--' : written;
    const selected = active === part && !disabled;
    return (
      // A label, so that the digits and caption of a disabled box count as its own.
      <label className="flex w-21 flex-col items-center gap-1.5">
        <div
          data-time-box={part}
          data-active={selected || undefined}
          className={cn(
            'relative grid h-18 w-21 place-items-center rounded-control time-slot',
            '-outline-offset-2 outline-2 outline-transparent outline-solid',
            'has-[input:focus]:outline-accent',
            disabled
              ? 'bg-disabled-bg text-disabled-text'
              : selected
                ? 'bg-accent-soft text-accent'
                : 'bg-row text-text has-[input:hover]:bg-row-hover',
            'forced-colors:border forced-colors:border-[CanvasText] forced-colors:outline-none',
            'forced-colors:data-active:border-[Highlight]',
            'forced-colors:has-[input:focus]:outline-2 forced-colors:has-[input:focus]:outline-solid',
            'forced-colors:has-[input:focus]:outline-[Highlight]',
            disabled && 'forced-colors:border-[GrayText] forced-colors:text-[GrayText]',
          )}
        >
          <span aria-hidden className="text-display-xs tracking-normal tabular-nums">
            <Crossfade swapKey={text}>{text}</Crossfade>
          </span>
          <input
            ref={(element) => {
              inputs.current[part] = element;
            }}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            role="spinbutton"
            aria-label={part === 'hour' ? labels.hour : labels.minute}
            aria-valuenow={value === null ? undefined : number}
            aria-valuemin={range(part)[0]}
            aria-valuemax={range(part)[1]}
            aria-valuetext={value === null ? labels.notSelected : written}
            data-time-part={part}
            // Unseen, under the digits that cross-fade: it takes the focus and the keys.
            className="absolute inset-0 size-full cursor-text rounded-control text-center opacity-0 disabled:cursor-not-allowed"
            value={text}
            disabled={disabled}
            readOnly={readOnly}
            onChange={onInput(part, text)}
            onKeyDown={onKeyDown(part)}
            onPaste={onPaste}
            onFocus={(event) => {
              setActive(part);
              event.target.select();
            }}
            // Not for another window: the digit on its way is finished when it comes back.
            onBlur={(event) => {
              const box = event.currentTarget;
              if (!hasFocus(box)) flush(part);
            }}
          />
        </div>
        <span
          aria-hidden
          className={cn(
            'text-body-xs text-text-muted motion-state',
            disabled && 'text-disabled-text forced-colors:text-[GrayText]',
          )}
        >
          {part === 'hour' ? labels.hour : labels.minute}
        </span>
      </label>
    );
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div dir="ltr" className="flex items-center gap-2">
        {box('hour')}
        <span aria-hidden className="text-display-xs tracking-normal text-text-subtle">
          {format.separator}
        </span>
        {box('minute')}
      </div>
      {twelve ? (
        <RadioGroup
          aria-label={labels.period}
          value={value === null ? null : String(half)}
          onValueChange={(next) => {
            const of = (Math.floor((at.current ?? start) / 60) % 12) * 60;
            emit(of + Number(next) * 720 + ((at.current ?? start) % 60));
          }}
          disabled={disabled}
          readOnly={readOnly}
          className="flex flex-row gap-1.5"
        >
          {format.periods.map((word, period) => (
            <Radio.Root
              key={period}
              value={String(period)}
              className={cn(slotClass, 'min-w-16 px-2')}
            >
              {word}
            </Radio.Root>
          ))}
        </RadioGroup>
      ) : null}
      {presets.length > 0 ? (
        <div role="group" aria-label={labels.presets} className="flex flex-wrap justify-center gap-1.5">
          {presets.map((preset) => {
            const time = toMinutes(preset);
            if (time === null) return null;
            const off = disabled || !isAllowed(time, limits);
            const pressed = time === value;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={pressed}
                data-checked={pressed || undefined}
                data-disabled={off || undefined}
                disabled={off}
                // As wide as the Figma pill for a 24-hour time. A longer one, such
                // as with AM or PM, keeps its distance from the ends, and the row wraps.
                className={cn(slotClass, 'min-w-16 px-2.5')}
                onClick={() => {
                  hold(null);
                  if (!readOnly && !pressed) emit(time);
                }}
              >
                <bdi dir="ltr">{format.time(time)}</bdi>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
