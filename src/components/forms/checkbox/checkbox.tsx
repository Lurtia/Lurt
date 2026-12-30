'use client';

import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { useState } from 'react';

import { cn } from '../../../lib/cn';
import { Choice, choiceAria, type ChoiceTextProps } from '../choice/choice';
import { checkboxBox, CheckboxMark, checkboxSizes, type CheckboxSize } from './checkbox-box';
import { useFormReset } from './use-form-reset';

/**
 * `ref`, `style`, `data-*`, `aria-*` and handlers go on the control. `id`, `name`
 * and `form` go on the native input behind it, so that `<label htmlFor>` and
 * forms work. An `aria-describedby` of your own is added to the description.
 */
export interface CheckboxProps
  extends Omit<BaseCheckbox.Root.Props, 'className' | 'children'>, ChoiceTextProps {
  /** Goes on the outermost element; other props go on the control. */
  className?: string;
  /**
   * The box: 16px or 20px.
   * @default 'sm'
   */
  size?: CheckboxSize;
}

/**
 * On, off or `indeterminate`, with an optional label and description that toggle
 * it. A form reset puts an uncontrolled one back on `defaultChecked`. It looks
 * invalid in an invalid `Field` or `CheckboxGroup`, or with `aria-invalid`.
 */
export function Checkbox({
  className,
  size = 'sm',
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  inputRef,
  disabled,
  ...props
}: CheckboxProps) {
  // Held here rather than by Base UI, which does not hear a form reset.
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const input = useFormReset(inputRef, () => {
    setUncontrolled(defaultChecked);
    return checked;
  });

  return (
    <Choice className={className} label={label} description={description}>
      {(aria, inFieldset) => (
        <BaseCheckbox.Root
          {...props}
          {...choiceAria(aria, props)}
          disabled={disabled || inFieldset}
          checked={checked ?? uncontrolled}
          onCheckedChange={(next, details) => {
            onCheckedChange?.(next, details);
            if (!details.isCanceled) setUncontrolled(next);
          }}
          inputRef={input}
          className={cn(
            checkboxBox,
            checkboxSizes[size],
            'choice-invalid',
            // A 24px target around the box, for a finger and for a box alone.
            'relative after:absolute after:-inset-1.5 touch-target',
          )}
        >
          <BaseCheckbox.Indicator
            render={(indicator, state) => (
              <CheckboxMark
                {...indicator}
                checked={state.checked}
                indeterminate={state.indeterminate}
              />
            )}
            className="checkbox-mark"
          />
        </BaseCheckbox.Root>
      )}
    </Choice>
  );
}
