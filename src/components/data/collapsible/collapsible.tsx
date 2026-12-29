'use client';

import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import { ChevronDown } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CollapsePanel } from '../internal/collapse-panel';

/** A bare header, a tinted tile, or a card. */
export type CollapsibleVariant = 'inline' | 'tile' | 'card';

/** A small button that hugs its label, or a full-width row. */
export type CollapsibleTriggerVariant = 'button' | 'row';

// While the panel moves it clips with the surface's bottom corners, or the
// content in it would stick out past them.
const rootStyles: Record<CollapsibleVariant, string> = {
  inline: '',
  tile: 'rounded-xl bg-row text-text *:data-[slot=collapsible-panel]:rounded-b-xl',
  // The header and the content keep 4px from the edge, so their corners are
  // concentric with the card's: 24px less 4px.
  card: 'rounded-xl bg-surface-raised p-1 text-text shadow-elevation-1 *:data-[slot=collapsible-panel]:rounded-b-snug',
};

// Forced colours drop the fill and the shadow.
const framedInForcedColors =
  'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid';

const panelStyles: Record<CollapsibleVariant, string> = {
  inline: 'pt-2',
  tile: 'px-2 pb-2',
  card: 'px-4 pb-4',
};

/** What every trigger of the component does, whatever it looks like. */
const triggerBase = cn(
  'group/collapsible-trigger cursor-pointer text-text outline-hidden motion-state',
  'focus-visible:shadow-focus-accent disabled:cursor-not-allowed disabled:text-disabled-text',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:outline-[GrayText]',
);

/** The header of a tile and of a card is the trigger itself. */
const headerStyles = cn(
  triggerBase,
  // Above the content while focused, or a fill at its top would cover the ring.
  'relative flex min-h-14 w-full items-center gap-3 py-2 text-start focus-visible:z-1',
);

const headerVariantStyles: Record<'tile' | 'card', string> = {
  tile: 'rounded-xl ps-5 pe-4 not-disabled:hover:bg-row-hover not-disabled:active:bg-neutral-soft',
  card: 'rounded-snug px-4 not-disabled:hover:bg-surface-hover not-disabled:active:bg-surface-pressed',
};

/** Points down while closed; turns up, in the accent colour, while open. */
function Chevron({ className }: { className?: string }) {
  return (
    <ChevronDown
      aria-hidden
      className={cn(
        'shrink-0 text-text-muted motion-state group-data-panel-open/collapsible-trigger:rotate-180',
        'group-data-panel-open/collapsible-trigger:not-group-disabled/collapsible-trigger:text-accent',
        'group-disabled/collapsible-trigger:text-disabled-text',
        'forced-colors:group-disabled/collapsible-trigger:text-[GrayText]',
        className,
      )}
    />
  );
}

/** Focus goes from content that is closing to the trigger that closed it. */
function focusTrigger(panel: HTMLElement) {
  const root = panel.closest<HTMLElement>('[data-slot=collapsible]');
  if (!root) return;
  const trigger = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-slot=collapsible-trigger]'),
  ].find(
    (button) =>
      button.closest('[data-slot=collapsible]') === root &&
      !panel.contains(button) &&
      !button.disabled,
  );
  if (trigger) {
    trigger.focus();
    return;
  }
  // Nothing to go back to, as when it is disabled: stay here, not on the page.
  if (!root.hasAttribute('tabindex')) {
    root.tabIndex = -1;
    root.addEventListener('blur', () => root.removeAttribute('tabindex'), { once: true });
  }
  root.focus();
}

export interface CollapsibleTriggerProps extends Omit<BaseCollapsible.Trigger.Props, 'className'> {
  /** Added to the button's own classes. */
  className?: string;
  /** A small button that hugs its label, or a full-width row. @default 'button' */
  variant?: CollapsibleTriggerVariant;
  /** The label. Long labels wrap. */
  children?: ReactNode;
  /**
   * Replaces the button with another one, such as an `IconButton`, which brings
   * its own look and content: `variant` and the chevron are left out.
   */
  render?: BaseCollapsible.Trigger.Props['render'];
}

const triggerVariantStyles: Record<CollapsibleTriggerVariant, string> = {
  button: cn(
    // 16px is a pill at its height of 32px, and stays clear of a wrapped label.
    'relative inline-flex min-h-8 max-w-full gap-1.5 self-start rounded-control-sm py-[calc(--spacing(2)-1px)] ps-3.5 pe-3 text-label-md touch-target',
    'not-disabled:hover:bg-surface-hover not-disabled:active:bg-surface-pressed',
  ),
  row: cn(
    'flex min-h-12 w-full justify-between gap-3 rounded-control-lg bg-row py-3 ps-4.5 pe-3.5 text-body-md-medium',
    'not-disabled:hover:bg-row-hover not-disabled:active:bg-neutral-soft',
  ),
};

/** The button that opens and closes a `CollapsiblePanel`. */
export function CollapsibleTrigger({
  className,
  variant = 'button',
  children,
  render,
  ...props
}: CollapsibleTriggerProps) {
  if (render) {
    return (
      <BaseCollapsible.Trigger
        data-slot="collapsible-trigger"
        {...props}
        className={className}
        render={render}
        // Passed on only when given: the element's own content stays otherwise.
        {...(children === undefined ? null : { children })}
      />
    );
  }
  return (
    <BaseCollapsible.Trigger
      data-slot="collapsible-trigger"
      {...props}
      className={cn(
        triggerBase,
        'relative items-center text-start focus-visible:z-1',
        triggerVariantStyles[variant],
        className,
      )}
    >
      <span className="min-w-0 wrap-anywhere">{children}</span>
      <Chevron className="size-4" />
    </BaseCollapsible.Trigger>
  );
}

export interface CollapsiblePanelProps extends Omit<
  BaseCollapsible.Panel.Props,
  'className' | 'render'
> {
  /** Added to the content inside the panel, so that padding and fill open and close with it. */
  className?: string;
}

/** The content that opens and closes. Its height eases, also when the content changes. */
export function CollapsiblePanel({ className, children, ...props }: CollapsiblePanelProps) {
  return (
    <BaseCollapsible.Panel
      data-slot="collapsible-panel"
      {...props}
      // Positioned, so that the focus ring of a control at the top of the
      // content lies over the trigger.
      className="relative motion-collapse-rest"
      render={(panelProps, state) => (
        <CollapsePanel
          {...panelProps}
          open={state.open}
          heightVariable="--collapsible-panel-height"
          onClosingWithFocus={focusTrigger}
        />
      )}
    >
      {/* Holds the margins of its children, so that its height is all of it. */}
      <div className={cn('flow-root wrap-anywhere empty:hidden', className)}>{children}</div>
    </BaseCollapsible.Panel>
  );
}

export interface CollapsibleProps extends Omit<BaseCollapsible.Root.Props, 'className' | 'title'> {
  /** Added to the root's own classes. */
  className?: string;
  /**
   * Adds a header with this text, and puts the children in a panel under it.
   * Without it, compose a `CollapsibleTrigger` and a `CollapsiblePanel`.
   */
  title?: ReactNode;
  /** With `title`: a bare header, a tinted tile, or a card. @default 'inline' */
  variant?: CollapsibleVariant;
  /** With `title`: keeps the closed content in the page, so form fields in it keep their values. @default false */
  keepMounted?: boolean;
  /** With `title`: lets the browser's page search find and open the closed content. @default false */
  hiddenUntilFound?: boolean;
}

/** One region that opens and closes under its own trigger. */
export function Collapsible({
  className,
  title,
  variant = 'inline',
  keepMounted,
  hiddenUntilFound,
  children,
  ...props
}: CollapsibleProps) {
  const titleId = useId();
  const framed = title !== undefined && title !== null && title !== false;

  return (
    <BaseCollapsible.Root
      data-slot="collapsible"
      {...props}
      className={cn(
        'flex w-full min-w-0 flex-col',
        framed && rootStyles[variant],
        framed && variant !== 'inline' && framedInForcedColors,
        className,
      )}
    >
      {!framed ? (
        children
      ) : (
        <>
          {variant === 'inline' ? (
            <div className="relative flex min-h-8 items-center justify-between gap-3 pointer-coarse:min-h-11">
              <span
                id={titleId}
                className={cn(
                  'min-w-0 text-body-md-semibold wrap-anywhere',
                  props.disabled && 'text-disabled-text forced-colors:text-[GrayText]',
                )}
              >
                {title}
              </span>
              <BaseCollapsible.Trigger
                data-slot="collapsible-trigger"
                aria-labelledby={titleId}
                className={cn(
                  triggerBase,
                  // Its hit area is the whole header.
                  'flex size-8 shrink-0 items-center justify-center rounded-control bg-surface-hover after:absolute after:inset-0',
                  'not-disabled:hover:bg-surface-pressed not-disabled:active:bg-neutral-soft',
                )}
              >
                <Chevron className="size-4" />
              </BaseCollapsible.Trigger>
            </div>
          ) : (
            <BaseCollapsible.Trigger
              data-slot="collapsible-trigger"
              className={cn(headerStyles, headerVariantStyles[variant])}
            >
              <span className="min-w-0 flex-1 text-body-md-semibold wrap-anywhere">{title}</span>
              <Chevron className="size-[18px]" />
            </BaseCollapsible.Trigger>
          )}
          <CollapsiblePanel
            className={panelStyles[variant]}
            keepMounted={keepMounted}
            hiddenUntilFound={hiddenUntilFound}
          >
            {children}
          </CollapsiblePanel>
        </>
      )}
    </BaseCollapsible.Root>
  );
}
