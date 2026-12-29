'use client';

import { createContext, type ReactNode, type RefObject } from 'react';

/** What a control tells the `Field` around it that Base UI cannot see. */
export interface ControlReport {
  /** The name it submits under, for a field that has none of its own. */
  name?: string | undefined;
  /** An error of its own, such as a tag it refused. */
  error?: ReactNode;
}

/** The name a control submits under and its value, or nothing while it submits nothing. */
export type ReadControl = () => readonly [name: string, value: unknown] | undefined;

/** The controls of a `Form` whose values are not the text in their inputs. */
export const FormValues = createContext<Map<string, ReadControl> | null>(null);

export const readFormValues = (controls: Map<string, ReadControl> | null) =>
  Object.fromEntries(
    [...(controls?.values() ?? [])].flatMap((read) => {
      const entry = read();
      return entry ? [entry] : [];
    }),
  );

/**
 * Set around the control of a `Field`, whose frame then stands in for the
 * control's own. `labelId` is the id of the field's label. `disabled` is for the
 * parts Base UI does not tell, such as the addons of an input group. `loading`
 * is the field's `validating` state, and `said` that its message has a screen
 * reader hear of it. A control whose value is not the text in its input puts it
 * in `value`, for the field's `validate`, and says the rest with `report`. It
 * calls `changed` when that value does, which Base UI would not see:
 * `useFieldValue` does both.
 */
export const InField = createContext<{
  labelId: string | undefined;
  disabled: boolean;
  loading: boolean;
  said: boolean;
  value: RefObject<unknown>;
  report: (report: ControlReport) => void;
  changed: (invalid: boolean) => void;
} | null>(null);
