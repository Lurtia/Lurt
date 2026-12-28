'use client';

import { useState } from 'react';

/** Why a value that was read cannot be picked. */
export type Refusal = 'unavailable' | 'unavailableInRange';

export type Problem = 'invalid' | Refusal | null;

/**
 * What is being typed into the field of a date, over the text of its value. It
 * becomes the value when it is committed, and stays, with what is wrong with
 * it, when it is no date.
 */
export function useDateDraft<Value>({
  valueKey,
  emptyKey,
  formatted,
  parse,
  refusal,
  yearOf,
}: {
  /** Changes when the value does; a draft over another value is dropped. */
  valueKey: string;
  /** The `valueKey` of no value. */
  emptyKey: string;
  formatted: string;
  parse: (text: string) => Value | null;
  refusal: (value: Value) => Refusal | null;
  /** The year that has to be written for the calendar to follow the typing. */
  yearOf: (value: Value) => number;
}) {
  const [draft, setDraft] = useState<{ text: string; of: string; left: boolean } | null>(null);
  if (draft && draft.of !== valueKey) setDraft(null);
  const current = draft?.of === valueKey ? draft : null;

  const read = (text: string): { value: Value | null; problem: Problem } => {
    if (!text.trim()) return { value: null, problem: null };
    const value = parse(text);
    if (value === null) return { value: null, problem: 'invalid' };
    const problem = refusal(value);
    return { value: problem ? null : value, problem };
  };
  const now = current ? read(current.text) : null;
  const complete = (text: string, value: Value) => text.includes(String(yearOf(value)));

  return {
    text: current ? current.text : formatted,
    /**
     * The date typed, where the draft can be picked and has its year in full:
     * "31/12/20" is on its way to another one.
     */
    shown: current && now?.value != null && complete(current.text, now.value) ? now.value : null,
    problem: now?.problem ?? null,
    /** What committing would take, or `undefined` where nothing is typed. */
    next: now?.value,
    /** Whether the field has been left with it: only then is it an error to show. */
    left: current?.left ?? false,
    /** Takes what has been typed, and returns the date to show for it, if any. */
    type(text: string) {
      setDraft({ text, of: valueKey, left: false });
      const { value } = read(text);
      return value !== null && complete(text, value) ? value : null;
    },
    /** The new value to take, or `null` where nothing was typed. */
    commit(): { value: Value | null } | null {
      if (!current) return null;
      const { value, problem } = read(current.text);
      // Text that is no date stays, over no value: a parent that keeps its value
      // shows that instead.
      setDraft(problem ? { text: current.text, of: emptyKey, left: true } : null);
      return { value };
    },
    clear: () => setDraft(null),
  };
}
