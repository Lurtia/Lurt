'use client';

import { Field as BaseField } from '@base-ui/react/field';
import { CircleCheck, CircleX, TriangleAlert, type LucideIcon } from 'lucide-react';
import {
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence, usePresence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { AutoHeight } from './auto-height';
import { FormValues, InField, readFormValues, type ControlReport } from './in-field';
import { ResetField } from './reset-field';
import { useErrorAnnouncement } from './use-error-announcement';
import { withoutCounts } from './without-counts';

/** What the message under the control says about its value. */
export type FieldStatus = 'default' | 'invalid' | 'valid' | 'warning' | 'validating';

/** The label above the control, or beside it. */
export type FieldOrientation = 'vertical' | 'horizontal';

export interface FieldProps extends Omit<BaseField.Root.Props, 'className' | 'children'> {
  /** The name of the control. */
  label?: ReactNode;
  /** A line under the label that says what to put in. */
  description?: ReactNode;
  /**
   * A line under the control. `status` gives it its colour and icon. An error
   * from `validate`, from the browser or from a `Form` takes its place.
   */
  message?: ReactNode;
  /**
   * `invalid` also marks the control. `validating` shows the loading line in a
   * Lurt text field, select, tags input or input group, and the loading wave of
   * an OTP input, and marks it busy, unless its own `loading` says otherwise. A
   * disabled field is `disabled`, not a status.
   * @default 'default'
   */
  status?: FieldStatus;
  /**
   * Marks the label with an asterisk. It is only the mark: give the control
   * `required` too.
   * @default false
   */
  required?: boolean;
  /** Says beside the label that the field may stay empty. @default false */
  optional?: boolean;
  /** The text of `optional`. @default 'Optional' */
  optionalLabel?: ReactNode;
  /**
   * `horizontal` puts the label and description in a column of their own. It
   * turns vertical where there is no room for both.
   * @default 'vertical'
   */
  orientation?: FieldOrientation;
  /** Goes on the outermost element, as the other attributes do. */
  className?: string;
  /**
   * The control. A `TextField`, `PasswordInput`, `InputGroup`, `TagsInput`,
   * `Textarea` or `Select` here takes no `label`, `helper` or `error` of its
   * own. A `CheckboxGroup` has its own label and message: it goes in the form as
   * it is.
   */
  children: ReactNode;
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

const icons: Partial<Record<FieldStatus, LucideIcon>> = {
  invalid: CircleX,
  valid: CircleCheck,
  warning: TriangleAlert,
};

const tones: Record<FieldStatus, string> = {
  default: 'text-text-muted',
  invalid: 'text-danger',
  valid: 'text-success',
  warning: 'text-warning',
  validating: 'text-text-muted',
};

// Disabled by the field, or everything in it by its own prop or a <fieldset>.
// One disabled choice among several does not grey the field.
const disabledText = [
  'group-data-disabled/field:text-disabled-text',
  'group-[:has(:is(input,textarea):disabled):not(:has(:is(input,textarea):enabled))]/field:text-disabled-text',
  'forced-colors:group-data-disabled/field:text-[GrayText]',
  'forced-colors:group-[:has(:is(input,textarea):disabled):not(:has(:is(input,textarea):enabled))]/field:text-[GrayText]',
];

/**
 * The message in the colour of its state. Another text or state cross-fades; a
 * count that changes does not.
 */
function Message({ state, children }: { state: FieldStatus; children: ReactNode }) {
  const Icon = icons[state];
  const text = typeof children === 'string' ? withoutCounts(children) : '';
  return (
    <Crossfade swapKey={`${state}:${text}`}>
      <span className={cn('flex items-start gap-1.5 motion-state', tones[state], disabledText)}>
        {Icon ? <Icon aria-hidden className="mt-px size-3.5 shrink-0" /> : null}
        <span className="min-w-0">{children}</span>
      </span>
    </Crossfade>
  );
}

const line = 'col-start-1 row-start-1 pt-1.5 motion-fade';

/**
 * A press on the label of a button that opens a list only focuses it, as with a
 * native select: the browser would click it.
 */
function focusOnly(event: MouseEvent<HTMLElement>) {
  const { control } = event.currentTarget as HTMLLabelElement;
  if (!control?.hasAttribute('aria-haspopup')) return;
  event.preventDefault();
  control.focus({ focusVisible: true } as FocusOptions);
}

/**
 * A label, a description, a message and a validation state around any control:
 * it names and describes the Base UI control or Lurt form control inside it.
 */
export function Field({
  label,
  description,
  message,
  status = 'default',
  required = false,
  optional = false,
  optionalLabel = 'Optional',
  orientation = 'vertical',
  disabled = false,
  invalid,
  name,
  validate,
  validationMode,
  actionsRef,
  className,
  children,
  ...props
}: FieldProps) {
  const horizontal = orientation === 'horizontal';
  // What the control has to say takes the place of the field's own.
  const [own, report] = useState<ControlReport>({});
  const value = useRef<unknown>(undefined);
  const actions = useRef<BaseField.Root.Actions>(null);
  useImperativeHandle(actionsRef, () => ({ validate: () => actions.current?.validate() }));
  // An error that stands, and a mode that judges while the field is used.
  const changed = (wasInvalid: boolean) => {
    if (wasInvalid || validationMode === 'onChange' || validationMode === 'onBlur') {
      actions.current?.validate();
    }
  };
  const formValues = useContext(FormValues);
  const refused = present(own.error);
  const shownState = refused ? 'invalid' : status;
  const shownMessage = refused ? own.error : message;
  const hasMessage = present(shownMessage);
  // An error of your own takes over from the browser's message and hands back to
  // it with a fade both ways: that message alone would come and go at once.
  const takesOver = shownState === 'invalid' && hasMessage;
  const native = usePresence(!takesOver);
  const messages = useErrorAnnouncement();
  const id = useId();
  const labelId = present(label) ? `${id}label` : undefined;

  return (
    <BaseField.Root
      {...props}
      actionsRef={actions}
      {...(validationMode && { validationMode })}
      data-field=""
      data-orientation={orientation}
      disabled={disabled}
      invalid={shownState === 'invalid' || invalid}
      name={name ?? own.name}
      validate={
        validate &&
        ((typed, values) =>
          validate(value.current ?? typed, { ...values, ...readFormValues(formValues) }))
      }
      className={cn(
        // Anywhere, or a word too long for the line widens the page.
        'group/field flex w-full wrap-anywhere',
        horizontal ? 'flex-row flex-wrap items-start gap-x-6 gap-y-1.5' : 'flex-col',
        className,
      )}
    >
      <ResetField />
      <div className={cn('flex min-w-0 flex-col', horizontal && 'w-50 max-w-full pt-0.5')}>
        {present(label) ? (
          <BaseField.Label
            id={labelId}
            onClick={focusOnly}
            aria-disabled={disabled || undefined}
            className={cn(
              'flex flex-wrap items-center gap-x-1 self-start text-label-sm text-text motion-state',
              horizontal ? 'mb-0.5' : 'mb-1.5',
              disabledText,
            )}
          >
            <Crossfade swapKey={typeof label === 'string' ? `text:${label}` : 'node'}>
              {label}
            </Crossfade>{' '}
            <Presence present={required}>
              <span className="motion-fade">
                <span aria-hidden className={cn('text-danger motion-state', disabledText)}>
                  *
                </span>
              </span>
            </Presence>{' '}
            <Presence present={optional}>
              <span className="motion-fade">
                <span className={cn('text-body-xs text-text-muted motion-state', disabledText)}>
                  {optionalLabel}
                </span>
              </span>
            </Presence>
          </BaseField.Label>
        ) : null}
        <AutoHeight>
          <div className="text-body-xs">
            <Presence present={present(description)}>
              <BaseField.Description
                // Disabled text may be faint only if it says that it is disabled.
                aria-disabled={disabled || undefined}
                className={cn('motion-fade', !horizontal && 'pb-1.5')}
              >
                {/* The colour has its own element: the paragraph's transition is the fade. */}
                <span className={cn('block text-text-muted motion-state', disabledText)}>
                  <Crossfade
                    swapKey={
                      typeof description === 'string'
                        ? `text:${withoutCounts(description)}`
                        : 'node'
                    }
                  >
                    {description}
                  </Crossfade>
                </span>
              </BaseField.Description>
            </Presence>
          </div>
        </AutoHeight>
      </div>
      <div className={cn('flex min-w-0 flex-col', horizontal && 'flex-[1_1_14rem]')}>
        <div className="flex flex-col">
          <InField
            value={{
              labelId,
              disabled,
              loading: status === 'validating',
              said: status === 'validating' && hasMessage,
              value,
              report,
              changed,
            }}
          >
            {children}
          </InField>
        </div>
        <AutoHeight>
          <div ref={messages} className="grid text-body-xs">
            {native.mounted ? (
              <BaseField.Error
                ref={native.ref as Ref<HTMLDivElement>}
                data-field-error=""
                data-leaving={takesOver ? '' : undefined}
                className={cn(line, 'peer/error', native.status && 'opacity-0')}
                render={({ children: reported, ...errorProps }) => (
                  <div {...errorProps}>
                    <Message state="invalid">{reported}</Message>
                  </div>
                )}
              />
            ) : null}
            <Presence present={hasMessage}>
              <BaseField.Description
                data-field-status={shownState === 'default' ? undefined : ''}
                aria-disabled={disabled || undefined}
                className={cn(
                  line,
                  !takesOver && 'peer-[:not([data-ending-style]):not(:empty)]/error:opacity-0',
                )}
              >
                <Message state={shownState}>{shownMessage}</Message>
              </BaseField.Description>
            </Presence>
          </div>
        </AutoHeight>
      </div>
    </BaseField.Root>
  );
}
