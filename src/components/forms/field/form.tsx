'use client';

import { Form as BaseForm } from '@base-ui/react/form';
import type { Ref } from 'react';

import { cn } from '../../../lib/cn';

export interface FormProps<
  Values extends Record<string, unknown> = Record<string, unknown>,
> extends Omit<BaseForm.Props<Values>, 'className'> {
  /** Goes on the form, merged with its own classes. */
  className?: string;
  /** The `<form>` element. */
  ref?: Ref<HTMLFormElement>;
}

/**
 * A column of fields, 16px apart. `errors` shows what a server said under the
 * field of that `name`, and a submit with an invalid field focuses the first.
 */
export function Form<Values extends Record<string, unknown> = Record<string, unknown>>({
  className,
  ...props
}: FormProps<Values>) {
  return <BaseForm<Values> {...props} className={cn('flex flex-col gap-4', className)} />;
}
