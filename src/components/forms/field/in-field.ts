'use client';

import { createContext, type ReactNode, type RefObject } from 'react';

/** What a control tells the `Field` around it that Base UI cannot see. */
export interface ControlReport {
  /** The name it submits under, for a field that has none of its own. */
  name?: string | undefined;
  /** An error of its own, such as a tag it refused. */
  error?: ReactNode;
}

export interface SentForm {
  /** Judges the fields, as a submit would. */
  judge: () => void;
  /** How many times it has been sent: a refused submit does not count. */
  sends: number;
  /** The `errors` it was last given. */
  errors: () => Readonly<Record<string, string | string[]>> | undefined;
}

/** What a dialog can ask of a `Form`, by its element. */
export const forms = new WeakMap<HTMLFormElement, SentForm>();

/** The tags of each tags input in a `Form`, which its values could not name. */
export const FormTags = createContext<Map<
  string,
  { name: string; tags: readonly string[] }
> | null>(null);

export const tagValues = (inputs: Map<string, { name: string; tags: readonly string[] }> | null) =>
  Object.fromEntries([...(inputs?.values() ?? [])].map(({ name, tags }) => [name, [...tags]]));

/**
 * Set around the control of a `Field`, whose frame then stands in for the
 * control's own. `labelId` is the id of the field's label. `disabled` is for the
 * parts Base UI does not tell, such as the addons of an input group. `loading`
 * is the field's `validating` state, and `said` that its message has a screen
 * reader hear of it. A control whose value is not the text in its input puts it
 * in `value`, for the field's `validate`, and says the rest with `report`. It
 * calls `changed` when that value does, which Base UI would not see.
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
