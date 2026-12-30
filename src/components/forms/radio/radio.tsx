'use client';

import { Field } from '@base-ui/react/field';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { useContext } from 'react';

import { cn } from '../../../lib/cn';
import { Choice, choiceAria, type ChoiceTextProps } from '../choice/choice';
import { forcedColorsEdge } from '../choice/forced-colors-edge';
import { InField } from '../field/in-field';

/** 16px or 20px across. */
export type RadioSize = 'sm' | 'md';

const circle = [
  'relative grid shrink-0 place-items-center rounded-full border-[1.5px] outline-hidden motion-state',
  'touch-target',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:border-line-input data-unchecked:not-data-disabled:bg-surface',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-surface-hover',
  'data-checked:not-data-disabled:border-accent data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:border-accent-hover',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'text-on-accent data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
  'data-disabled:data-unchecked:border-line data-disabled:data-checked:border-disabled-bg',
  // Forced colours keep the border but no fill, so it carries the state. Over the
  // hover and disabled borders above, whose selectors are the more specific.
  'forced-colors:data-checked:not-data-disabled:border-[Highlight]!',
  'forced-colors:data-disabled:border-[GrayText]!',
  ...forcedColorsEdge,
];

// The dot is only a background, which forced colours paint over.
const dot =
  'rounded-full bg-current motion-swap forced-colors:bg-[Highlight] forced-colors:data-disabled:bg-[GrayText]';

const sizes: Record<RadioSize, { control: string; dot: string }> = {
  sm: { control: 'size-4', dot: 'size-[6.4px]' },
  md: { control: 'size-5', dot: 'size-2' },
};

/**
 * `ref`, `style`, `data-*`, `aria-*` and handlers go on the control. `id` goes on
 * the native input behind it, so that `<label htmlFor>` works. An
 * `aria-describedby` of your own is added to the description.
 */
export interface RadioProps<Value = string>
  extends Omit<BaseRadio.Root.Props<Value>, 'className' | 'children'>, ChoiceTextProps {
  /** Goes on the outermost element; other props go on the control. */
  className?: string;
  /** @default 'sm' */
  size?: RadioSize;
}

/**
 * One choice out of several. Put it in a `RadioGroup`. It looks invalid in an
 * invalid `Field`, or with `aria-invalid` on it or on its group.
 */
export function Radio<Value = string>({
  className,
  size = 'sm',
  label,
  description,
  ...props
}: RadioProps<Value>) {
  const inField = useContext(InField) !== null;
  const radio = (
    <Choice className={className} label={label} description={description}>
      {(aria, inFieldset) => (
        <BaseRadio.Root
          {...props}
          {...choiceAria(aria, props)}
          disabled={props.disabled || inFieldset}
          className={cn(circle, 'choice-invalid', sizes[size].control)}
        >
          <BaseRadio.Indicator className={cn(dot, sizes[size].dot)} />
        </BaseRadio.Root>
      )}
    </Choice>
  );
  // In a Field each radio needs an id of its own, or all of them would be the
  // one the field's label names and toggles.
  return inField ? <Field.Item className="contents">{radio}</Field.Item> : radio;
}
