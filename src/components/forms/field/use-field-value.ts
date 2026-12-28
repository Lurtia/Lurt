'use client';

import {
  useContext,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react';

import { FormValues, InField } from './in-field';

const numbers = new WeakMap<Blob, number>();
let last = 0;

/** One text for a value, in which another file of the same name is another one. */
const textOf = (value: unknown) =>
  JSON.stringify(value, (_, item: unknown) => {
    if (typeof Blob !== 'function' || !(item instanceof Blob)) return item;
    if (!numbers.has(item)) numbers.set(item, ++last);
    return numbers.get(item);
  });

/**
 * For a control whose value is not the text in its input: gives it to the
 * `validate` of the `Field` around it and to the `onFormSubmit` of its `Form`.
 * `submits` answers with the name it submits under, or nothing while it submits
 * nothing, and is asked only when the values are read.
 *
 * With `judge`, the `Field` also judges the value again when it changes, which
 * it would not see in the text: `control` is the element it marks invalid, and
 * `committed` what has to change, where `value` runs ahead of it.
 */
export function useFieldValue(
  value: unknown,
  submits: () => string | undefined,
  judge?: { control: RefObject<Element | null>; committed?: unknown },
) {
  const around = useContext(InField);
  const field = around?.value;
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

  const text = judge ? textOf(judge.committed === undefined ? value : judge.committed) : '';
  const seen = useRef(text);
  useLayoutEffect(() => {
    if (seen.current === text) return;
    seen.current = text;
    around?.changed(judge?.control.current?.getAttribute('aria-invalid') === 'true');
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
