'use client';

import { Field } from '@base-ui/react/field';
import { useContext } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../../data/internal/cross-fade';
import { Select, type SelectProps } from '../select/select';
import { SelectLookContext, type SelectLook } from '../select/select-look';
import { addonCrossFade, addonHeights, addonText, InputGroupContext } from './input-group-context';

/** A select with no visible label must be named. */
type Named =
  { 'aria-label': string } | { 'aria-labelledby': string; 'aria-label'?: string | undefined };

/** Besides these, takes what a single `Select` without a search field takes. */
export type InputAddonSelectProps = Omit<
  SelectProps,
  | 'size'
  | 'label'
  | 'helper'
  | 'error'
  | 'multiple'
  | 'searchable'
  | 'searchPlaceholder'
  | 'resultsMessage'
  | 'loading'
  | 'loadingLabel'
  | 'aria-label'
  | 'aria-labelledby'
> &
  Named;

const disabledTrigger = [
  // By `data-disabled`, and by `:disabled` for a <fieldset> around the field.
  'data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-disabled-text',
  'disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled-text',
  'forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:outline-[GrayText]',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:outline-[GrayText]',
];

/** A small select inside the pill of an `InputGroup`, such as a currency. */
export function InputAddonSelect({
  className,
  disabled,
  placeholder = 'Select',
  ...props
}: InputAddonSelectProps) {
  const group = useContext(InputGroupContext);
  const off = group.disabled || disabled;

  const look: SelectLook = {
    trigger: cn(
      'group/trigger relative flex min-w-0 cursor-pointer select-none items-center gap-1 rounded-control',
      'touch-target',
      'bg-row ps-3 pe-2 text-text outline-hidden motion-state',
      addonHeights[group.size],
      addonText[group.size],
      'not-data-disabled:hover:bg-row-hover data-popup-open:bg-row-hover',
      'focus-visible:shadow-focus-accent',
      // Forced colours drop the fill: the outline is the edge of the pill.
      'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
      'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2',
      'forced-colors:focus-visible:outline-[Highlight]',
      disabledTrigger,
      className,
    ),
    icon: cn(
      'grid size-3.5 shrink-0 place-items-center text-text-muted motion-state [&_svg]:size-3.5',
      'data-popup-open:rotate-180',
      'group-data-disabled/trigger:text-disabled-text group-disabled/trigger:text-disabled-text',
    ),
    value: (text, content) => (
      <CrossFade inline id={text} className={addonCrossFade}>
        <span className="min-w-0 truncate">{content}</span>
      </CrossFade>
    ),
  };

  return (
    // A field of its own, or the select would take the label and the name of the group.
    <Field.Root render={<span />} className="flex min-w-0" disabled={off ?? false}>
      <SelectLookContext.Provider value={look}>
        <Select {...(props as SelectProps)} placeholder={placeholder} disabled={off ?? false} />
      </SelectLookContext.Provider>
    </Field.Root>
  );
}
