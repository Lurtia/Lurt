'use client';

import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';

export interface TextareaProps
  extends Omit<ComponentProps<'textarea'>, 'className' | 'children'>, FieldProps {
  /** Goes on the outermost element; other props go on the textarea. */
  className?: string;
  /** Called with the new text, and Base UI's details of the change, as it is typed. */
  onValueChange?: Field.Control.Props['onValueChange'];
}

/**
 * A multi-line text field with a label and a helper or error message under it.
 * Without a `label`, give it an `aria-label` or `aria-labelledby`.
 *
 * It does not grow or resize: `rows` sets its height, at least 96px.
 */
export function Textarea({
  className,
  label,
  helper,
  error,
  disabled,
  id,
  name,
  value,
  defaultValue,
  onValueChange,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: TextareaProps) {
  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {label ? (
        <Field.Label
          aria-disabled={disabled || undefined}
          className={cn(
            fieldLabel,
            // Disabled by its own prop or by a <fieldset> around the field.
            'group-has-[textarea:disabled]/field:text-disabled-text',
            'forced-colors:group-has-[textarea:disabled]/field:text-[GrayText]',
          )}
        >
          {label}
        </Field.Label>
      ) : null}
      <Field.Control
        id={id}
        name={name}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        // Here and not on the textarea, so they add to what the field says
        // instead of replacing it.
        aria-describedby={describedBy}
        aria-invalid={ariaInvalid}
        render={<textarea {...props} />}
        className={cn(
          'field-border field-text-motion block min-h-24 w-full resize-none rounded-xl px-[15px] py-[11px]',
          'text-body-md text-text',
          'disabled:cursor-not-allowed disabled:text-disabled-text',
        )}
      />
    </FieldFrame>
  );
}
