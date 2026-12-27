'use client';

import { Field } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { AutoHeight } from './auto-height';

export interface FieldProps {
  /** Text above the control. */
  label?: ReactNode;
  /** Text below the control. */
  helper?: ReactNode;
  /**
   * Marks the field invalid. A message replaces the helper text; `true` turns
   * the helper text red and keeps it.
   */
  error?: ReactNode;
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

const message = 'col-start-1 row-start-1 pt-1.5 motion-fade';

/**
 * Label, control and message of a field. The helper text and the error message
 * cross-fade in one spot; `Field.Error` shows what a `Form` or the browser's
 * validation reports.
 */
export function FieldFrame({
  helper,
  error,
  disabled,
  className,
  children,
}: Pick<FieldProps, 'helper' | 'error'> & {
  disabled?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  const invalid = present(error) && error !== undefined;
  const hasMessage = invalid && error !== true;

  return (
    <Field.Root
      className={cn('group/field flex w-full flex-col', className)}
      disabled={disabled ?? false}
      invalid={invalid || undefined}
    >
      {children}
      <AutoHeight>
        <div className="grid text-body-xs">
          {invalid ? null : <Field.Error className={cn(message, 'peer/error text-danger')} />}
          <Presence present={present(helper) && !hasMessage}>
            <Field.Description
              className={cn(
                message,
                'text-text-muted',
                'peer-[:not([data-ending-style]):not(:empty)]/error:opacity-0',
              )}
            >
              <span className="motion-state group-data-disabled/field:text-disabled-text group-data-invalid/field:text-danger">
                {helper}
              </span>
            </Field.Description>
          </Presence>
          <Presence present={hasMessage}>
            <Field.Description className={cn(message, 'text-danger')}>{error}</Field.Description>
          </Presence>
        </div>
      </AutoHeight>
    </Field.Root>
  );
}
