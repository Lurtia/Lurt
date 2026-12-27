'use client';

import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { useState } from 'react';

import { cn } from '../../../lib/cn';
import { Choice, type ChoiceTextProps } from '../choice/choice';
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
 * it. A form reset puts an uncontrolled one back on `defaultChecked`.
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
  ...props
}: CheckboxProps) {
  // Held here rather than by Base UI, which does not hear a form reset.
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const input = useFormReset(inputRef, () => setUncontrolled(defaultChecked));

  return (
    <Choice className={className} label={label} description={description}>
      {(aria) => (
        <BaseCheckbox.Root
          {...props}
          aria-labelledby={props['aria-labelledby'] ?? aria['aria-labelledby']}
          // The description stays when the caller adds its own, an error say.
          aria-describedby={
            [aria['aria-describedby'], props['aria-describedby']].filter(Boolean).join(' ') ||
            undefined
          }
          checked={checked ?? uncontrolled}
          onCheckedChange={(next, details) => {
            onCheckedChange?.(next, details);
            if (!details.isCanceled) setUncontrolled(next);
          }}
          inputRef={input}
          className={cn(
            checkboxBox,
            checkboxSizes[size],
            // A 24px target around the box, for a finger and for a box alone.
            'after:absolute after:-inset-1.5',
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
