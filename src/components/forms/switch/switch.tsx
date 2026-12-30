'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { useState } from 'react';

import { cn } from '../../../lib/cn';
import { Choice, choiceAria, type ChoiceTextProps } from '../choice/choice';
import { forcedColorsEdge } from '../choice/forced-colors-edge';
import { useFormReset } from './use-form-reset';

/** The Figma sizes: a 16, 20 or 24px high track. */
export type SwitchSize = 'sm' | 'md' | 'lg';

const track = [
  'inline-flex shrink-0 items-center rounded-full p-0.5 outline-hidden motion-state',
  // At least 24px high to hit, however low the track is.
  'relative after:absolute after:inset-x-0 after:top-1/2 after:h-6 after:-translate-y-1/2 touch-target',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:bg-line-input',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-text-muted',
  'data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'data-disabled:bg-disabled-bg',
  // Forced colours drop backgrounds: draw the track's edge (the border takes
  // half the padding, so the thumb stays put) and fill it when checked. They
  // must beat the state colours above.
  'forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-px',
  'forced-colors:data-checked:border-[Highlight]! forced-colors:data-checked:bg-[Highlight]!',
  'forced-colors:data-disabled:border-[GrayText]!',
  'forced-colors:data-disabled:data-checked:border-[GrayText]!',
  'forced-colors:data-disabled:data-checked:bg-[GrayText]!',
  ...forcedColorsEdge,
];

// The colour goes in --switch-knob, so that switch-thumb can paint it where it
// belongs.
const thumb = [
  'block shrink-0 rounded-full switch-thumb [--switch-knob:var(--lurt-knob)]',
  'data-disabled:[--switch-knob:var(--lurt-disabled-text)]',
  'forced-colors:[--switch-knob:CanvasText]!',
  'forced-colors:data-checked:[--switch-knob:HighlightText]!',
  'forced-colors:data-disabled:[--switch-knob:GrayText]!',
  'forced-colors:data-disabled:data-checked:[--switch-knob:Canvas]!',
];

// The thumb's size, how far it travels and how much it stretches while pressed.
const sizes: Record<SwitchSize, { track: string; thumb: string }> = {
  sm: {
    track: 'h-4 w-7',
    thumb: 'h-3 [--switch-size:--spacing(3)] [--switch-travel:--spacing(3)] [--switch-stretch:3px]',
  },
  md: {
    track: 'h-5 w-9',
    thumb: 'h-4 [--switch-size:--spacing(4)] [--switch-travel:--spacing(4)] [--switch-stretch:4px]',
  },
  lg: {
    track: 'h-6 w-11',
    thumb: 'h-5 [--switch-size:--spacing(5)] [--switch-travel:--spacing(5)] [--switch-stretch:5px]',
  },
};

export interface SwitchProps
  extends Omit<BaseSwitch.Root.Props, 'className' | 'children'>, ChoiceTextProps {
  /** Goes on the outermost element; other props go on the control. */
  className?: string;
  /** @default 'sm' */
  size?: SwitchSize;
  /**
   * Whether the switch is on, when you hold the state. A form reset does not
   * change it: restore it in the form's `onReset`.
   */
  checked?: boolean;
  /**
   * Whether it starts on, when the switch holds the state. A form reset goes
   * back to it.
   * @default false
   */
  defaultChecked?: boolean;
  /** Runs on every flip by the user. `details.cancel()` keeps the old state. */
  onCheckedChange?: BaseSwitch.Root.Props['onCheckedChange'];
  /**
   * Goes on the hidden checkbox, not on the control, so that a
   * `<label htmlFor>` names and flips the switch.
   */
  id?: string;
}

/**
 * Turns a setting on or off at once. It looks invalid in an invalid `Field`, or
 * with `aria-invalid`.
 */
export function Switch({
  className,
  size = 'sm',
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  inputRef,
  ...props
}: SwitchProps) {
  const [own, setOwn] = useState(defaultChecked);
  const resettableRef = useFormReset(inputRef, () => {
    setOwn(defaultChecked);
    return checked ?? defaultChecked;
  });

  return (
    <Choice className={className} label={label} description={description}>
      {(aria, inFieldset) => (
        <BaseSwitch.Root
          {...props}
          {...choiceAria(aria, props)}
          disabled={props.disabled || inFieldset}
          checked={checked ?? own}
          onCheckedChange={(next, details) => {
            onCheckedChange?.(next, details);
            if (!details.isCanceled) setOwn(next);
          }}
          inputRef={resettableRef}
          className={cn(track, 'switch-invalid', sizes[size].track)}
        >
          <BaseSwitch.Thumb className={cn(thumb, sizes[size].thumb)} />
        </BaseSwitch.Root>
      )}
    </Choice>
  );
}
