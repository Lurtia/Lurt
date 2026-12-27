'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import type { ComponentProps, ReactNode, Ref } from 'react';

import { cn } from '../../../lib/cn';
import { CheckboxBox } from '../checkbox/checkbox-box';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';
import { toSections, type Section, type SelectOption, type SelectOptions } from './options';
import { ValueText } from './value-text';

type RootProps<Multiple extends boolean | undefined> = BaseSelect.Root.Props<string, Multiple>;

export interface SelectProps<Multiple extends boolean | undefined = false>
  extends Omit<RootProps<Multiple>, 'children' | 'items'>, FieldProps {
  /** Options, or groups of options with a heading. */
  options: SelectOptions;
  /** @default 'Choose an option' */
  placeholder?: ReactNode;
  /** @default 'sm' */
  size?: FieldSize;
  /** Goes on the outermost element. */
  className?: string;
  popupClassName?: string;
  /** The trigger button. */
  ref?: Ref<HTMLButtonElement>;
  'aria-label'?: ComponentProps<'button'>['aria-label'];
  'aria-labelledby'?: ComponentProps<'button'>['aria-labelledby'];
}

// A selected option keeps its fill when highlighted, so the keyboard position
// shows as a ring there.
const option = [
  'flex h-10 shrink-0 cursor-pointer select-none items-center rounded-full pr-3.5 pl-4',
  'text-text outline-hidden motion-state',
  'data-highlighted:bg-surface-hover',
  'data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-disabled-text',
];

const singleOption = [
  'gap-2 text-body-md',
  'data-selected:bg-accent-soft data-selected:text-body-md-medium data-selected:text-accent',
  'data-selected:focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
];

const multipleOption = 'gap-2.5 text-label-md';

const groupLabel = 'flex h-8 shrink-0 items-start px-4 pt-3 pb-1.5 text-overline-sm uppercase text-text-muted';

function OptionContent({
  item,
  selected,
  multiple,
}: {
  item: SelectOption;
  selected: boolean;
  multiple: boolean;
}) {
  if (multiple) {
    return (
      <>
        <CheckboxBox checked={selected} disabled={item.disabled ?? false} />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      </>
    );
  }
  return (
    <>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <span aria-hidden className="size-4 shrink-0 motion-swap" data-inactive={!selected || undefined}>
        <Check className="size-4" />
      </span>
    </>
  );
}

function Option({ item, multiple }: { item: SelectOption; multiple: boolean }) {
  return (
    <BaseSelect.Item
      value={item.value}
      label={item.label}
      disabled={item.disabled ?? false}
      className={cn(option, multiple ? multipleOption : singleOption)}
      render={(props, state) => (
        <div {...props}>
          <OptionContent item={item} selected={state.selected} multiple={multiple} />
        </div>
      )}
    />
  );
}

function Options({ sections, multiple }: { sections: Section[]; multiple: boolean }) {
  return sections.map((section, index) => {
    const items = section.options.map((item) => (
      <Option key={item.value} item={item} multiple={multiple} />
    ));
    if (section.label === undefined) return items;
    return (
      <BaseSelect.Group key={`${index}${section.label}`} className="flex shrink-0 flex-col gap-1">
        <BaseSelect.GroupLabel className={groupLabel}>{section.label}</BaseSelect.GroupLabel>
        {items}
      </BaseSelect.Group>
    );
  });
}

/** The value of a select, single or multiple, as a list. */
const toValues = (value: unknown) =>
  (Array.isArray(value) ? value : value == null ? [] : [value]) as string[];

export function Select<Multiple extends boolean | undefined = false>({
  options,
  label,
  helper,
  error,
  placeholder = 'Choose an option',
  size = 'sm',
  className,
  popupClassName,
  ref,
  multiple,
  disabled,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: SelectProps<Multiple>) {
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);
  const isMultiple = Boolean(multiple);

  const renderValue = (value: unknown) => {
    const text = toValues(value)
      .map((entry) => flat.find((item) => item.value === entry)?.label ?? entry)
      .join(', ');
    return <ValueText id={text}>{text || placeholder}</ValueText>;
  };

  const select = (
    <BaseSelect.Root<string, Multiple>
      {...props}
      items={flat}
      multiple={multiple}
      disabled={disabled}
    >
      {label ? <BaseSelect.Label className={fieldLabel}>{label}</BaseSelect.Label> : null}
      <BaseSelect.Trigger
        ref={ref}
        data-field-control=""
        // Spread only when given: an explicit undefined would unhook Select.Label.
        {...(ariaLabel && { 'aria-label': ariaLabel })}
        {...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy })}
        className={cn(
          'field-border group/trigger flex w-full cursor-pointer select-none items-center rounded-full',
          'text-left text-text motion-state',
          'data-placeholder:not-data-disabled:text-text-muted',
          'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
          fieldSizes[size],
        )}
      >
        <BaseSelect.Value className="min-w-0 flex-1">{renderValue}</BaseSelect.Value>
        <BaseSelect.Icon
          className={cn(
            'grid shrink-0 place-items-center text-text-muted motion-state data-popup-open:rotate-180',
            'group-data-disabled/trigger:text-disabled-text',
            fieldIcons[size],
          )}
        >
          <ChevronDown />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="z-modal outline-hidden"
          sideOffset={8}
          align="start"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup
            className={cn(
              'flex max-h-[min(var(--available-height),25rem)] max-w-(--available-width) flex-col gap-1',
              'rounded-[28px] bg-surface-raised p-2 shadow-elevation-4 outline-hidden motion-pop',
              'w-max min-w-60',
              popupClassName,
            )}
          >
            <BaseSelect.List className="flex min-h-0 flex-col gap-1 overflow-y-auto">
              <Options sections={sections} multiple={isMultiple} />
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );

  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {select}
    </FieldFrame>
  );
}

export type { SelectOption, SelectOptionGroup, SelectOptions } from './options';
