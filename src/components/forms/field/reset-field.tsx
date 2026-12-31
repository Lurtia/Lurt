'use client';

import { DEFAULT_VALIDITY_STATE } from '@base-ui/react/internals/field-constants';
import { useFieldRootContext } from '@base-ui/react/internals/field-root-context';
import { useFormContext } from '@base-ui/react/internals/form-context';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

/** `answered`: the errors the `Form` was given are an action's answer, and stay. */
export type Reset = (answered: boolean) => void;

/** What a `Form` runs as it is reset: one for each of its fields. */
export const FormResets = createContext<Set<Reset> | null>(null);

/**
 * Goes inside a `Field.Root`, and makes it new as its `Form` is reset. Base UI
 * knows nothing of a reset: an error would stay, and after a submit the values
 * put back would be judged at once, as "required" under every empty field.
 */
export function ResetField() {
  const resets = useContext(FormResets);
  const { submitCountRef, clearErrors } = useFormContext();
  const { name, setValidityData, setDirty, setTouched, validation } = useFieldRootContext();
  const [last, setLast] = useState<{ answered: boolean } | null>(null);
  const clear = useRef<Reset>(() => {});

  useEffect(() => {
    clear.current = (answered) => {
      // A validator still on its way would bring its error back.
      validation.change(undefined, true);
      setValidityData(({ initialValue }) => ({
        state: DEFAULT_VALIDITY_STATE,
        error: '',
        errors: [],
        value: null,
        initialValue,
      }));
      setDirty(false);
      setTouched(false);
      if (!answered) clearErrors(name);
    };
  });

  useEffect(() => {
    if (!resets) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset: Reset = (answered) => {
      // At once: what the controls put back is judged at the next submit.
      submitCountRef.current = 0;
      // After they have, or a field that is judged as it changes stays so.
      clearTimeout(timer);
      timer = setTimeout(() => setLast({ answered }));
    };
    resets.add(reset);
    return () => {
      resets.delete(reset);
      clearTimeout(timer);
    };
  }, [resets, submitCountRef]);

  // Behind the render that has the values put back, and what judged them.
  useEffect(() => {
    if (last) clear.current(last.answered);
  }, [last]);

  return null;
}
