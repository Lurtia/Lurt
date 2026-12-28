'use client';

import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { CollapsePanel } from '../internal/collapse-panel';
import { useListKey, useListMotion } from '../internal/list-motion';
import { focusNear } from './focus-near';

/** Separate tiles, or rows with dividers on one card. */
export type AccordionVariant = 'tiles' | 'plain';

/** The level of the heading around each title: `h2` to `h6`. */
export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;

const AccordionContext = createContext<{
  variant: AccordionVariant;
  headingLevel: AccordionHeadingLevel;
}>({ variant: 'tiles', headingLevel: 3 });

export interface AccordionProps<Value = unknown> extends Omit<
  BaseAccordion.Root.Props<Value>,
  'className'
> {
  /** Added to the list's own classes. */
  className?: string;
  /** Rows are tiles, or plain with dividers on one card. @default 'tiles' */
  variant?: AccordionVariant;
  /** The heading around each title, to fit the page's outline. @default 3 */
  headingLevel?: AccordionHeadingLevel;
}

/** One section open at a time; pass `multiple` for more. Give the items a `key` and a `value`. */
export function Accordion<Value = unknown>({
  className,
  variant = 'tiles',
  headingLevel = 3,
  children,
  ref,
  ...props
}: AccordionProps<Value>) {
  const root = useRef<HTMLDivElement>(null);

  // Before the list makes a removed item inert: its focus moves to a neighbour.
  useLayoutEffect(() => {
    const element = root.current;
    const focused = document.activeElement;
    if (!element || !focused) return;
    const item = [...element.children].find((child) => child.contains(focused));
    if (!item?.hasAttribute('data-list-key')) return;
    const keys = new Set(
      Children.toArray(children)
        .filter(isValidElement)
        .map((child) => String(child.key)),
    );
    const gone = (other: Element) => !keys.has(other.getAttribute('data-list-key') as string);
    if (gone(item)) focusNear(element, item, gone);
  });

  const list = useListMotion<HTMLDivElement>(children, { gap: variant === 'tiles' ? 2 : 0 });
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);

  return (
    <AccordionContext.Provider value={{ variant, headingLevel }}>
      <BaseAccordion.Root
        {...props}
        ref={(element: HTMLDivElement | null) => {
          root.current = element;
          list.ref.current = element;
        }}
        className={cn(
          'relative flex w-full flex-col',
          variant === 'tiles'
            ? 'gap-0.5'
            : [
                'rounded-xl bg-surface-raised p-2 shadow-soft-4',
                // Forced colours drop the fill and the shadow.
                'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
              ],
          className,
        )}
      >
        {list.children}
      </BaseAccordion.Root>
    </AccordionContext.Provider>
  );
}

/** Focus goes from a closing answer to its title, or to the nearest one. */
function focusTitle(panel: HTMLElement) {
  const item = panel.parentElement;
  const list = item?.parentElement;
  if (item && list) focusNear(list, item);
}

const itemStyles: Record<AccordionVariant, string> = {
  tiles: cn(
    'motion-tile rounded-[6px] bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
    // Not on touch screens, where a tap would leave the tile hovered.
    '[@media(hover:hover)]:not-data-disabled:has-[>[data-slot=accordion-header]>button:hover]:bg-row-hover',
    'has-[>[data-slot=accordion-header]>button:focus-visible]:shadow-[inset_0_0_0_2px_var(--lurt-focus-ring)]',
  ),
  // The line between two items. It comes and goes with the item below.
  plain: cn(
    'motion-divider not-last:pb-px after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-divider last:after:opacity-0',
    'has-[+[data-exiting]:last-child]:pb-0 has-[+[data-exiting]:last-child]:after:opacity-0',
    'forced-colors:after:bg-[CanvasText]',
  ),
};

const triggerStyles: Record<AccordionVariant, string> = {
  tiles: 'min-h-14 pe-4 ps-5 motion-state',
  // Its hover tile keeps 2px from the line, as in the simple table.
  plain: cn(
    'my-0.5 min-h-13 rounded-[6px] px-4 not-data-disabled:hover:bg-surface-hover',
    'focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-focus-ring)]',
    // The outer tiles are concentric with the card: its 24px radius less the 8px
    // to its edge, so they drop their margin on that side and keep the item's
    // height. An open last item ends in its answer, so its title keeps the small
    // corners there. Only the item's own title: an accordion nested in the first
    // item is not at the card's edge.
    '[[data-list-key]:first-child>[data-slot=accordion-header]>&]:mt-0 [[data-list-key]:first-child>[data-slot=accordion-header]>&]:min-h-13.5',
    '[[data-list-key]:last-child>[data-slot=accordion-header]>&]:mb-0 [[data-list-key]:last-child>[data-slot=accordion-header]>&]:min-h-13.5',
    '[[data-list-key]:first-child>[data-slot=accordion-header]>&]:rounded-t-[16px]',
    '[[data-list-key]:last-child>[data-slot=accordion-header]>&]:not-data-panel-open:rounded-b-[16px]',
    'motion-tile',
  ),
};

/** Turns forced colours' grey on for what is disabled. */
const disabledIcon =
  'group-data-disabled/trigger:text-disabled-text forced-colors:group-data-disabled/trigger:text-[GrayText]';

export interface AccordionItemProps extends Omit<BaseAccordion.Item.Props, 'className' | 'title'> {
  /** Added to the item's own classes. */
  className?: string;
  /** The text of the button that opens the item. Long titles wrap. */
  title: ReactNode;
  /** The answer, shown while the item is open. */
  children?: ReactNode;
}

/** A title and the answer it opens. `value` names it in the accordion's `value`. */
export function AccordionItem({ className, title, children, ...props }: AccordionItemProps) {
  const { variant, headingLevel } = useContext(AccordionContext);
  const listKey = useListKey();
  const Heading = `h${headingLevel}` as const;
  return (
    <BaseAccordion.Item
      data-list-key={listKey}
      {...props}
      className={cn('relative', itemStyles[variant], className)}
    >
      <BaseAccordion.Header data-slot="accordion-header" className="flex" render={<Heading />}>
        <BaseAccordion.Trigger
          data-slot="accordion-trigger"
          className={cn(
            'group/trigger flex w-full cursor-pointer items-center gap-3 py-2 text-start text-label-lg font-semibold text-text outline-hidden',
            'data-disabled:cursor-not-allowed data-disabled:text-disabled-text forced-colors:data-disabled:text-[GrayText]',
            triggerStyles[variant],
          )}
        >
          <span className="min-w-0 flex-1 wrap-anywhere">{title}</span>
          {variant === 'tiles' ? (
            <ChevronDown
              aria-hidden
              className={cn(
                'size-[18px] shrink-0 text-text-muted motion-state group-data-panel-open/trigger:rotate-180 group-data-panel-open/trigger:not-group-data-disabled/trigger:text-accent',
                disabledIcon,
              )}
            />
          ) : (
            // Plus and minus cross-fade in one spot. They scale through
            // `transform`, which motion-swap transitions.
            <span
              aria-hidden
              className="grid size-[18px] shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-[18px]"
            >
              <span
                className={cn(
                  'text-text-muted motion-swap group-data-panel-open/trigger:opacity-0 motion-safe:group-data-panel-open/trigger:transform-[scale(0.6)]',
                  disabledIcon,
                )}
              >
                <Plus />
              </span>
              <span
                className={cn(
                  'text-accent opacity-0 motion-swap group-data-panel-open/trigger:opacity-100 motion-safe:transform-[scale(0.6)] motion-safe:group-data-panel-open/trigger:transform-[scale(1)]',
                  disabledIcon,
                )}
              >
                <Minus />
              </span>
            </span>
          )}
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel
        data-slot="accordion-panel"
        className="text-text-muted motion-collapse data-disabled:text-disabled-text forced-colors:data-disabled:text-[GrayText]"
        // A disabled item's answer says so: its grey text is exempt from contrast.
        render={(panelProps, state) => (
          <CollapsePanel
            {...panelProps}
            aria-disabled={state.disabled || undefined}
            open={state.open}
            heightVariable="--accordion-panel-height"
            onClosingWithFocus={focusTitle}
          />
        )}
      >
        <div
          className={cn(
            'text-body-md wrap-anywhere empty:hidden',
            variant === 'tiles' ? 'px-5 pb-[18px]' : 'px-4 pb-3.5',
          )}
        >
          {children}
        </div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}
