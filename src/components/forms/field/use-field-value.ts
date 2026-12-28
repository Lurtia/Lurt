'use client';

import { useContext, useId, useInsertionEffect, useLayoutEffect, useRef } from 'react';

import { FormValues, InField } from './in-field';

/**
 * For a control whose value is not the text in its input: gives it to the
 * `validate` of the `Field` around it and to the `onFormSubmit` of its `Form`.
 * `submits` answers with the name it submits under, or nothing while it submits
 * nothing, and is asked only when the values are read.
 */
export function useFieldValue(value: unknown, submits: () => string | undefined) {
  const field = useContext(InField)?.value;
  const controls = useContext(FormValues);
  const id = useId();
  const latest = useRef({ value, submits });

  // Before Base UI's layout effects call `validate`.
  useInsertionEffect(() => {
    latest.current = { value, submits };
    if (!field) return;
    field.current = value;
    return () => {
      field.current = undefined;
    };
  });

  useLayoutEffect(() => {
    if (!controls) return;
    controls.set(id, () => {
      const name = latest.current.submits();
      const now = latest.current.value;
      // A list of its own for whoever reads it to change.
      return name ? [name, Array.isArray(now) ? [...(now as unknown[])] : now] : undefined;
    });
    return () => void controls.delete(id);
  }, [controls, id]);
}
