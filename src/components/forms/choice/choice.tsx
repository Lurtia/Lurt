'use client';

import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { useFieldsetDisabled } from './use-fieldset-disabled';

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

/** A line that cross-fades as its text comes, changes or goes, easing its height. */
function Line({ text, className }: { text: ReactNode; className?: string | false }) {
  const shown = present(text);
  return (
    <Crossfade
      resize
      swapKey={typeof text === 'string' ? `text:${text}` : shown ? 'node' : 'none'}
      // Leaving text stays in the row with no height, so that the column keeps
      // its width and the text does not wrap anew while it fades.
      className="[&>[inert]]:static! [&>[inert]]:h-0"
    >
      {shown ? <span className={cn('block', className)}>{text}</span> : null}
    </Crossfade>
  );
}

/**
 * A click on a row that is not a `<label>` still reaches the control, which
 * answers for itself, as whatever is interactive in the text does.
 */
function clickControl(event: MouseEvent<HTMLElement>) {
  const controls = '[role=checkbox], [role=radio], [role=switch]';
  const row = event.currentTarget;
  const own = (event.target as Element).closest(`${controls}, a, button, input, select, textarea`);
  if (own && row.contains(own)) return;
  const control = row.querySelector<HTMLElement>(controls);
  if (!control || control.hasAttribute('data-disabled')) return;
  // Or a <label> of the caller's around the row would toggle it back.
  event.preventDefault();
  // Not focused first: a ring would show, as after no click.
  control.click();
}

/** The text beside a control, mounted with the first it ever has. */
function Text({
  id,
  appear,
  label,
  description,
}: ChoiceTextProps & { id: string; appear: boolean }) {
  // Text that comes to a control already on screen starts from none, to fade in.
  const [started, setStarted] = useState(!appear);
  useLayoutEffect(() => setStarted(true), []);

  return (
    // Long words break instead of pushing the page wider.
    <span className="flex min-w-0 flex-col wrap-anywhere">
      <span
        id={`${id}label`}
        className="text-label-md text-text motion-state group-has-data-disabled/choice:text-disabled-text forced-colors:group-has-data-disabled/choice:text-[GrayText]"
      >
        <Line text={started ? label : null} />
      </span>
      <span
        id={`${id}description`}
        className="text-body-xs text-text-muted motion-state group-has-data-disabled/choice:text-disabled-text forced-colors:group-has-data-disabled/choice:text-[GrayText]"
      >
        {/* The space between the lines is the description's, to ease with it. */}
        <Line text={started ? description : null} className={present(label) && 'pt-0.5'} />
      </span>
    </span>
  );
}

/**
 * A checkbox, radio or switch with its text, all of which toggles the control and
 * hovers it (`group-hover/choice`). A row that starts with a label is a
 * `<label>`. A description alone is no label: it would be read as the name, over
 * a label of the caller's own.
 */
export function Choice({
  label,
  description,
  className,
  children,
}: ChoiceTextProps & {
  className?: string | undefined;
  /** `inFieldset`: a disabled `<fieldset>` disables the control. */
  children: (aria: ChoiceAria, inFieldset: boolean) => ReactNode;
}) {
  const id = useId();
  const row = useRef<HTMLLabelElement>(null);
  const inFieldset = useFieldsetDisabled(row);
  const hasLabel = present(label);
  const hasDescription = present(description);
  const hasText = hasLabel || hasDescription;
  const [bare] = useState(!hasText);
  const [texted, setTexted] = useState(hasText);
  if (hasText && !texted) setTexted(true);
  const aria: ChoiceAria = {
    ...(hasLabel && { 'aria-labelledby': `${id}label` }),
    ...(hasDescription && { 'aria-describedby': `${id}description` }),
  };
  // It stays what it was at first: another element would remount the control,
  // and its focus would be lost.
  const [Root] = useState<'label' | 'span'>(() => (hasLabel ? 'label' : 'span'));

  return (
    <Root
      ref={row}
      onClick={Root === 'span' && hasText ? clickControl : undefined}
      className={cn(
        // Relative, or the control's hidden input, which is absolute, escapes a
        // scrolling box around the row and makes the whole page scroll.
        'group/choice relative inline-flex cursor-pointer select-none items-center gap-2.5',
        // The whole row is the target, so a finger gets a row of its own.
        Root === 'span' && !hasText ? undefined : 'pointer-coarse:min-h-11',
        'has-data-disabled:cursor-not-allowed',
        className,
      )}
    >
      {children(aria, inFieldset)}
      {texted ? <Text id={id} appear={bare} label={label} description={description} /> : null}
    </Root>
  );
}
