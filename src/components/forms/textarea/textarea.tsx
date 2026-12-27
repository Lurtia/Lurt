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
  onValueChange?: Field.Control.Props['onValueChange'];
}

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
  ...props
}: TextareaProps) {
  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {label ? <Field.Label className={fieldLabel}>{label}</Field.Label> : null}
      <Field.Control
        id={id}
        name={name}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        render={<textarea {...props} />}
        className={cn(
          'field-border block min-h-24 w-full resize-none rounded-[20px] px-[15px] py-[11px]',
          'text-body-md text-text motion-state',
          'placeholder:text-text-muted placeholder:motion-state',
          'disabled:cursor-not-allowed disabled:text-disabled-text disabled:placeholder:text-disabled-text',
        )}
      />
    </FieldFrame>
  );
}
