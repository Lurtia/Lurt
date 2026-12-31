'use client';

import { Form as BaseForm } from '@base-ui/react/form';
import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { FormValues, readFormValues, type ReadControl } from './in-field';
import { FormResets, type Reset } from './reset-field';
import { answer, letThrough, lurtForms } from './send-form';

export interface FormProps<
  Values extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<BaseForm.Props<Values>, 'className' | 'onFormSubmit'> {
  /** Goes on the form, merged with its own classes. */
  className?: string;
  /**
   * Runs with the values of the fields once all of them are valid. Where the
   * confirm button of an `AlertDialog` submits the form, what it returns answers
   * for the dialog, as with `onConfirm`: a promise keeps it open and pending,
   * and `false`, returned or resolved to, keeps it open.
   */
  onFormSubmit?: (values: Values, details: BaseForm.SubmitEventDetails) => unknown;
  /** The `<form>` element. */
  ref?: Ref<HTMLFormElement>;
}

/**
 * A column of fields, 16px apart. `errors` shows what a server said under the
 * field of that `name`, and a submit with an invalid field focuses the first. A
 * reset takes the errors away, and the fields are judged again at the next submit.
 * With an `action` the errors stay: React resets the form after each run, and
 * they are what the action answered.
 */
export function Form<Values extends Record<string, unknown> = Record<string, unknown>>({
  className,
  onFormSubmit,
  onSubmit,
  onReset,
  ref,
  actionsRef,
  ...props
}: FormProps<Values>) {
  const actions = useRef<BaseForm.Actions>(null);
  useImperativeHandle(actionsRef, () => ({
    validate: (name?: string) => actions.current?.validate(name),
  }));
  const own = useRef<HTMLFormElement>(null);
  const calledOff = useRef(false);
  const acted = useRef(false);
  const element = useCallback(
    (form: HTMLFormElement | null) => {
      own.current = form;
      if (form) lurtForms.add(form);
      if (typeof ref === 'function') return ref(form);
      if (ref) ref.current = form;
    },
    [ref],
  );
  const [controls] = useState(() => new Map<string, ReadControl>());
  const [resets] = useState(() => new Set<Reset>());
  return (
    <FormValues value={controls}>
      <FormResets value={resets}>
        <BaseForm<Values>
          {...props}
          ref={element}
          actionsRef={actions}
          onReset={(event) => {
            onReset?.(event);
            const answered = acted.current || typeof props.action === 'function';
            if (!event.defaultPrevented) resets.forEach((reset) => reset(answered));
          }}
          // Base UI calls this for what it lets through, and only for that.
          onSubmit={(event) => {
            // A button's own action, which React follows with a reset too.
            const { submitter } = event.nativeEvent as SubmitEvent;
            acted.current = submitter?.hasAttribute('formaction') ?? false;
            calledOff.current = !letThrough(event.currentTarget);
            if (calledOff.current) event.preventDefault();
            else onSubmit?.(event);
          }}
          // Base UI reads a control by the text in its input, which is not always its
          // value: tags, a date written out, files.
          onFormSubmit={
            onFormSubmit &&
            ((values, details) => {
              if (calledOff.current) return;
              answer(own.current, () =>
                onFormSubmit({ ...values, ...readFormValues(controls) }, details),
              );
            })
          }
          className={cn('flex flex-col gap-4', className)}
        />
      </FormResets>
    </FormValues>
  );
}
