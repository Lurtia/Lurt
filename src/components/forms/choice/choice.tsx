'use client';

import { useId, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

export interface ChoiceTextProps {
  /** Text beside the control. Without it, name the control with `aria-label`. */
  label?: ReactNode;
  /** A second line under the label. */
  description?: ReactNode;
}

/** What names and describes the control. */
export interface ChoiceAria {
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

/**
 * The names and descriptions for the control. A name of the caller's own replaces
 * the label; a description, an error say, is read after the description, not
 * instead of it. Spread after the control's own props. An attribute with nothing
 * in it is left out, so that it does not hide one of Base UI's.
 */
export function choiceAria(aria: ChoiceAria, own: ChoiceAria): ChoiceAria {
  const labelledBy = own['aria-labelledby'] ?? aria['aria-labelledby'];
  const describedBy = [aria['aria-describedby'], own['aria-describedby']].filter(Boolean).join(' ');
  return {
    ...(labelledBy && { 'aria-labelledby': labelledBy }),
    ...(describedBy && { 'aria-describedby': describedBy }),
  };
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

/**
 * A checkbox, radio or switch with its text. The whole row is a `<label>`, so it
 * all toggles the control and hovers it (`group-hover/choice`).
 */
export function Choice({
  label,
  description,
  className,
  children,
}: ChoiceTextProps & {
  className?: string | undefined;
  children: (aria: ChoiceAria) => ReactNode;
}) {
  const id = useId();
  const hasLabel = present(label);
  const hasDescription = present(description);
  const aria: ChoiceAria = {
    ...(hasLabel && { 'aria-labelledby': `${id}label` }),
    ...(hasDescription && { 'aria-describedby': `${id}description` }),
  };
  const Root = hasLabel || hasDescription ? 'label' : 'span';

  return (
    <Root
      className={cn(
        // Relative, or the control's hidden input, which is absolute, escapes a
        // scrolling box around the row and makes the whole page scroll.
        'group/choice relative inline-flex cursor-pointer select-none items-center gap-2.5',
        'has-data-disabled:cursor-not-allowed',
        className,
      )}
    >
      {children(aria)}
      {hasLabel || hasDescription ? (
        // Long words break instead of pushing the page wider.
        <span className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
          {hasLabel ? (
            <span
              id={`${id}label`}
              className="text-label-md text-text motion-state group-has-data-disabled/choice:text-disabled-text forced-colors:group-has-data-disabled/choice:text-[GrayText]"
            >
              {label}
            </span>
          ) : null}
          {hasDescription ? (
            <span
              id={`${id}description`}
              className="text-body-xs text-text-muted motion-state group-has-data-disabled/choice:text-disabled-text forced-colors:group-has-data-disabled/choice:text-[GrayText]"
            >
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </Root>
  );
}
