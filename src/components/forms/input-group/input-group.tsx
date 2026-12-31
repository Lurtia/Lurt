'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { CrossFade } from '../../data/internal/cross-fade';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { InField } from '../field/in-field';
import { fieldInput, fieldLabel, type FieldSize } from '../field/field-styles';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { useControlPress } from '../field/use-control-press';
import { useSwapKey } from '../field/use-swap-key';
import {
  addonCrossFade,
  addonHeights,
  addonText,
  groupDisabledText,
  InputGroupContext,
} from './input-group-context';

/**
 * Besides these, takes every prop of an `<input>` and of Base UI's `Input`. Give
 * it a `label`, or an `aria-label` where there is no room for one, or put it in
 * a `Field`, which then names it.
 */
export interface InputGroupProps
  extends Omit<Input.Props, 'className' | 'size' | 'children'>, FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /**
   * 32, 40 or 48px high.
   * @default 'sm'
   */
  size?: FieldSize;
  /**
   * What stands before the text, on the right in right-to-left text:
   * `InputAddon`, `InputAddonButton`, `InputAddonIconButton` or
   * `InputAddonSelect`. One that is added or removed eases in or out, and one of
   * another kind cross-fades; give two of the same component different `key`s
   * for that.
   */
  leadingAddon?: ReactNode;
  /** What stands after the text. It behaves as `leadingAddon` does. */
  trailingAddon?: ReactNode;
}

const controlHeights: Record<FieldSize, string> = {
  sm: 'h-8 pointer-coarse:min-h-11',
  md: 'h-10 pointer-coarse:min-h-11',
  lg: 'h-12',
};
// The space between the text and the pill's edge or an addon.
const inputPadding: Record<FieldSize, string> = { sm: 'px-2', md: 'px-3', lg: 'px-4' };

const input = '[data-input-group-input]';

/** The place of one addon. It eases to the width of what is put in it. */
function Slot({ addon, size, end }: { addon: ReactNode; size: FieldSize; end?: boolean }) {
  const present = addon !== undefined && addon !== null && addon !== false && addon !== '';
  const swapKey = useSwapKey(present ? addon : null);
  const slot = useRef<HTMLSpanElement>(null);

  // A button that leaves or is replaced with focus would drop it on <body>.
  useLayoutEffect(() => {
    const box = slot.current;
    const focused = box && activeElementOf(box);
    if (!box?.contains(focused) || (present && !focused?.closest('[inert]'))) return;
    box.parentElement?.querySelector<HTMLElement>(input)?.focus();
  }, [present, swapKey]);

  return (
    <span
      ref={slot}
      data-field-addon=""
      className="flex min-w-0 has-[button,[data-addon-icon]]:shrink-0"
    >
      <CrossFade
        inline
        id={present ? swapKey : ''}
        // A height even when empty, so that an addon eases in from nothing. What
        // leaves after the text stays by the end of the field, where it was.
        className={cn(
          'items-center',
          addonCrossFade,
          // Without motion an addon that leaves for good keeps its place until
          // it has faded, instead of the value moving underneath it.
          'motion-reduce:[&:has(>:empty:not([inert]))>[inert]]:static',
          addonHeights[size],
          end && 'justify-end [&>[inert]]:end-0',
        )}
      >
        {present ? addon : null}
      </CrossFade>
    </span>
  );
}

/** A field with addons inside its pill: a prefix, an icon, a button or a small select. */
export function InputGroup({
  className,
  size = 'sm',
  label,
  helper,
  error,
  leadingAddon,
  trailingAddon,
  disabled = false,
  loading: loadingProp,
  loadingLabel,
  'aria-busy': ariaBusy,
  ...props
}: InputGroupProps) {
  const press = useControlPress(input);
  const field = useContext(InField);
  const busy = useFieldLoading(loadingProp, loadingLabel);

  return (
    <InputGroupContext.Provider
      value={{ size, disabled: disabled || Boolean(field?.disabled), inField: true }}
    >
      <FieldFrame
        className={cn('min-w-0', className)}
        helper={helper}
        error={error}
        disabled={disabled}
      >
        {label ? (
          <Field.Label
            aria-disabled={disabled || undefined}
            className={cn(fieldLabel, groupDisabledText)}
          >
            {label}
          </Field.Label>
        ) : null}
        <div
          data-field-control=""
          className={cn(
            // With the border, the addons are 4px from the edge of the pill.
            'field-border relative flex w-full cursor-text items-center rounded-control px-[calc(--spacing(1)-1px)] motion-state',
            'has-[[data-input-group-input]:disabled]:cursor-not-allowed',
            controlHeights[size],
          )}
          {...press}
        >
          <Slot addon={leadingAddon} size={size} />
          <Input
            {...props}
            disabled={disabled}
            aria-busy={busy.loading || ariaBusy}
            data-input-group-input=""
            className={cn(
              // Long texts give up room in proportion, so that some of the value
              // stays; buttons keep theirs, and the input takes what is left.
              'min-w-0 flex-[1_1_4rem]',
              inputPadding[size],
              addonText[size],
              fieldInput,
            )}
          />
          <Slot addon={trailingAddon} size={size} end />
          <LoadingLine loading={busy.loading} label={busy.loadingLabel} area={input} />
        </div>
      </FieldFrame>
    </InputGroupContext.Provider>
  );
}
