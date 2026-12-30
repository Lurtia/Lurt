'use client';

import { Field } from '@base-ui/react/field';
import { useContext, type ReactNode, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence, usePresence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { AutoHeight } from './auto-height';
import { InField } from './in-field';
import { ResetField } from './reset-field';
import { useErrorAnnouncement } from './use-error-announcement';
import { withoutCounts } from './without-counts';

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
  /**
   * Shows the loading line along the bottom of the field and marks the control
   * `aria-busy`. Nothing else changes, and the field can still be used. Inside a
   * `Field`, its `validating` state does the same.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says
   * nothing.
   * @default 'Loading'
   */
  loadingLabel?: string;
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

const message = 'col-start-1 row-start-1 pt-1.5 motion-fade';

/** A message whose text changes cross-fades from the old text to the new. */
const changing = (text: ReactNode) => (
  <Crossfade swapKey={typeof text === 'string' ? `text:${withoutCounts(text)}` : 'node'}>
    {text}
  </Crossfade>
);

/**
 * Label, control and message of a field. The helper text and the error message
 * cross-fade in one spot; `Field.Error` shows what a `Form` or the browser's
 * validation reports.
 *
 * Inside a `Field` the control joins that field instead: its label, description
 * and message are the field's, and `helper` and `error` are not shown.
 */
export function FieldFrame({
  helper,
  error,
  disabled,
  name,
  messageId,
  className,
  children,
}: Pick<FieldProps, 'helper' | 'error'> & {
  disabled?: boolean | undefined;
  /** For a control that does not give its input a name itself. */
  name?: string | undefined;
  /** Goes on the box of the message, for a control that must point at it itself. */
  messageId?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  const invalid = present(error) && error !== undefined;
  const hasMessage = invalid && error !== true;
  // An `error` takes over from the browser's message and hands back to it with a
  // fade both ways: that message alone would come and go at once.
  const native = usePresence(!invalid);
  const messages = useErrorAnnouncement();
  const joined = useContext(InField);

  if (joined) {
    return (
      <div className={cn('flex w-full flex-col wrap-anywhere', className)}>
        <InField value={null}>{children}</InField>
      </div>
    );
  }

  return (
    <Field.Root
      data-field=""
      // Anywhere, or a word too long for the line widens the page.
      className={cn('group/field flex w-full flex-col wrap-anywhere', className)}
      disabled={disabled ?? false}
      invalid={invalid || undefined}
      name={name}
    >
      <ResetField />
      {children}
      <AutoHeight>
        <div ref={messages} id={messageId} className="grid text-body-xs">
          {native.mounted ? (
            <Field.Error
              ref={native.ref as Ref<HTMLDivElement>}
              data-field-error=""
              data-leaving={invalid ? '' : undefined}
              className={cn(message, 'peer/error text-danger', native.status && 'opacity-0')}
              render={({ children: reported, ...props }) => (
                <div {...props}>{changing(reported)}</div>
              )}
            />
          ) : null}
          <Presence present={present(helper) && !hasMessage}>
            <Field.Description
              // Disabled text may be faint only if it says that it is disabled.
              aria-disabled={disabled || undefined}
              className={cn(
                message,
                'text-text-muted',
                'peer-[:not([data-ending-style]):not(:empty)]/error:opacity-0',
              )}
            >
              <span
                className={cn(
                  'motion-state',
                  // Not by data-invalid: a helper on its way out would turn red.
                  error === true && 'text-danger',
                  'group-data-disabled/field:text-disabled-text',
                  // A disabled <fieldset> around the field; a disabled addon alone is not it.
                  'group-has-[input:disabled:not(:where([data-field-addon]_*)),textarea:disabled]/field:text-disabled-text',
                  'forced-colors:group-data-disabled/field:text-[GrayText]',
                  'forced-colors:group-has-[input:disabled:not(:where([data-field-addon]_*)),textarea:disabled]/field:text-[GrayText]',
                )}
              >
                {changing(helper)}
              </span>
            </Field.Description>
          </Presence>
          <Presence present={hasMessage}>
            <Field.Description data-field-error="" className={cn(message, 'text-danger')}>
              {changing(error)}
            </Field.Description>
          </Presence>
        </div>
      </AutoHeight>
    </Field.Root>
  );
}
