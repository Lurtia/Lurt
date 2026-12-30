'use client';

import { DEFAULT_VALIDITY_STATE } from '@base-ui/react/internals/field-constants';
import { useFieldRootContext } from '@base-ui/react/internals/field-root-context';
import { useFormContext } from '@base-ui/react/internals/form-context';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

/** What a `Form` runs as it is reset: one for each of its fields. */
export const FormResets = createContext<Set<() => void> | null>(null);

/**
 * Goes inside a `Field.Root`, and makes it new as its `Form` is reset. Base UI
 * knows nothing of a reset: an error would stay, and after a submit the values
 * put back would be judged at once, as "required" under every empty field.
 */
export function ResetField() {
  const resets = useContext(FormResets);
  const { submitCountRef, clearErrors } = useFormContext();
  const { name, setValidityData, setDirty, setTouched, validation } = useFieldRootContext();
  const [count, setCount] = useState(0);
  const clear = useRef(() => {});

  useEffect(() => {
    clear.current = () => {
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
      clearErrors(name);
    };
  });

  useEffect(() => {
    if (!resets) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      // At once: what the controls put back is judged at the next submit.
      submitCountRef.current = 0;
      // After they have, or a field that is judged as it changes stays so.
      clearTimeout(timer);
      timer = setTimeout(() => setCount((before) => before + 1));
    };
    resets.add(reset);
    return () => {
      resets.delete(reset);
      clearTimeout(timer);
    };
  }, [resets, submitCountRef]);

  // Behind the render that has the values put back, and what judged them.
  useEffect(() => {
    if (count > 0) clear.current();
  }, [count]);

  return null;
}
