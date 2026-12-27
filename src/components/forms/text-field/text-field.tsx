'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldGaps, fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';

export interface TextFieldProps
  extends Omit<Input.Props, 'className' | 'size' | 'children'>, FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** @default 'sm' */
  size?: FieldSize;
  leadingIcon?: ReactNode;
  /** An icon, or a small button such as "show password". */
  trailingIcon?: ReactNode;
}

function Adornment({ icon, size }: { icon: ReactNode; size: FieldSize }) {
  return (
    <Presence present={Boolean(icon)}>
      <span
        className={cn(
          'grid shrink-0 place-items-center text-text-muted motion-collapse-x',
          // Only clip while collapsing, or a button in here loses its focus ring.
          'not-data-starting-style:not-data-ending-style:overflow-visible',
          'group-data-disabled/field:text-disabled-text',
          fieldIcons[size],
        )}
        style={{ '--collapse-gap': fieldGaps[size] } as CSSProperties}
      >
        {icon}
      </span>
    </Presence>
  );
}

/** A press on the padding or an icon belongs to the input. */
function focusInput(event: MouseEvent<HTMLDivElement>) {
  const field = event.currentTarget;
  const own = (event.target as Element).closest('input, button, a, [tabindex]');
  // Only inside the field: a dialog around it has a tabindex too.
  if (own && field.contains(own)) return;
  event.preventDefault();
  field.querySelector('input')?.focus();
}

export function TextField({
  className,
  size = 'sm',
  label,
  helper,
  error,
  leadingIcon,
  trailingIcon,
  disabled,
  ...props
}: TextFieldProps) {
  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {label ? <Field.Label className={fieldLabel}>{label}</Field.Label> : null}
      <div
        data-field-control=""
        className={cn(
          'field-border flex w-full cursor-text items-center rounded-full motion-state',
          'has-[input:disabled]:cursor-not-allowed',
          fieldSizes[size],
        )}
        onMouseDown={focusInput}
      >
        <Adornment icon={leadingIcon} size={size} />
        <Input
          {...props}
          disabled={disabled}
          className={cn(
            'min-w-0 flex-1 self-stretch bg-transparent text-text outline-hidden motion-state',
            'placeholder:text-text-muted placeholder:motion-state',
            'disabled:cursor-not-allowed disabled:text-disabled-text disabled:placeholder:text-disabled-text',
          )}
        />
        <Adornment icon={trailingIcon} size={size} />
      </div>
    </FieldFrame>
  );
}
