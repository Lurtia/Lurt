'use client';

import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react';
import {
  createContext,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { activeElementOf } from '../../../lib/has-focus';
import { Crossfade } from '../../feedback/shared/crossfade';
import { CollapsePanel } from '../internal/collapse-panel';
import { toEntries, useListKey, useListMotion } from '../internal/list-motion';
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
    const focused = element && activeElementOf(element);
    if (!element || !focused) return;
    const item = [...element.children].find((child) => child.contains(focused));
    if (!item?.hasAttribute('data-list-key')) return;
    const keys = new Set(toEntries(children).map((entry) => entry.key));
    const gone = (other: Element) => !keys.has(other.getAttribute('data-list-key') as string);
    if (gone(item)) focusNear(element, item, gone);
  });

  const list = useListMotion<HTMLDivElement>(children);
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
                'rounded-xl bg-surface-raised p-surface shadow-soft-4',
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
    'motion-tile rounded-xs bg-row first:rounded-t-lg last:rounded-b-lg',
    // Its edge, where the fill is that of what it lies on.
    'shadow-[inset_0_0_0_1px_var(--lurt-row-edge)]',
    // Forced colours drop the fill that sets one tile apart from the next.
    'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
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
  // The tile draws the ring, not the title inside it.
  tiles: 'min-h-14 pe-4 ps-5 motion-state focus-visible:shadow-none',
  // Its hover tile keeps 2px from the line, as in the simple table.
  plain: cn(
    'my-0.5 min-h-13 rounded-xs px-4 not-data-disabled:hover:bg-surface-hover',
    'focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-focus-ring)]',
    // The outer tiles are concentric with the card: its 24px radius less the 8px
    // to its edge, so they drop their margin on that side and keep the item's
    // height. An open last item ends in its answer, so its title keeps the small
    // corners there. Only the item's own title: an accordion nested in the first
    // item is not at the card's edge.
    '[[data-list-key]:first-child>[data-slot=accordion-header]>&]:mt-0 [[data-list-key]:first-child>[data-slot=accordion-header]>&]:min-h-13.5',
    '[[data-list-key]:last-child>[data-slot=accordion-header]>&]:mb-0 [[data-list-key]:last-child>[data-slot=accordion-header]>&]:min-h-13.5',
    '[[data-list-key]:first-child>[data-slot=accordion-header]>&]:rounded-t-lg',
    '[[data-list-key]:last-child>[data-slot=accordion-header]>&]:not-data-panel-open:rounded-b-lg',
    'motion-tile-edge',
  ),
};

/** Turns forced colours' grey on for what is disabled. */
const disabledIcon =
  'group-data-disabled/trigger:text-disabled-text forced-colors:group-data-disabled/trigger:text-[GrayText]';

/** Changes when plain text does, so the old title can fade out under the new one. */
const textKey = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : 'node';

/** Either chevron of a tile: muted, accent while open. */
const chevron = cn(
  'text-text-muted motion-state group-data-panel-open/trigger:not-group-data-disabled/trigger:text-accent',
  disabledIcon,
);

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
            'group/trigger relative flex w-full cursor-pointer items-center gap-3 py-2 text-start text-label-lg font-semibold text-text touch-target',
            'data-disabled:cursor-not-allowed data-disabled:text-disabled-text forced-colors:data-disabled:text-[GrayText]',
            rowFocusRing,
            triggerStyles[variant],
          )}
        >
          {/* A new text fades in over the old, and the row eases to its height. */}
          <Crossfade resize swapKey={textKey(title)} className="min-w-0 flex-1 wrap-anywhere">
            {title}
          </Crossfade>
          {variant === 'tiles' ? (
            // The chevron turns over. With reduced motion, where nothing turns,
            // one pointing up fades in over it instead.
            <span
              aria-hidden
              className="grid size-[18px] shrink-0 *:col-start-1 *:row-start-1 *:size-[18px]"
            >
              <ChevronDown
                className={cn(
                  chevron,
                  'motion-safe:group-data-panel-open/trigger:rotate-180 motion-reduce:group-data-panel-open/trigger:opacity-0',
                )}
              />
              <ChevronUp
                className={cn(
                  chevron,
                  'opacity-0 group-data-panel-open/trigger:opacity-100 motion-safe:hidden',
                )}
              />
            </span>
          ) : (
            // Plus and minus cross-fade in one spot.
            <span
              aria-hidden
              className="grid size-[18px] shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-[18px]"
            >
              <span
                className={cn(
                  'text-text-muted motion-swap group-data-panel-open/trigger:opacity-0 motion-safe:group-data-panel-open/trigger:scale-60',
                  disabledIcon,
                )}
              >
                <Plus className="motion-state" />
              </span>
              <span
                className={cn(
                  'text-accent opacity-0 motion-swap group-data-panel-open/trigger:opacity-100 motion-safe:scale-60 motion-safe:group-data-panel-open/trigger:scale-100',
                  disabledIcon,
                )}
              >
                <Minus className="motion-state" />
              </span>
            </span>
          )}
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel
        data-slot="accordion-panel"
        className={cn(
          'text-text-muted motion-collapse data-disabled:text-disabled-text forced-colors:data-disabled:text-[GrayText]',
          // At rest, focus rings reach out at the top; the sides have padding.
          'data-settled:overflow-x-clip data-settled:overflow-y-visible',
          // Over the two above: a waiting answer takes no room at all.
          'data-waiting:h-0! data-waiting:overflow-hidden! data-waiting:opacity-0',
        )}
        // A disabled item's answer says so: its grey text is exempt from contrast.
        render={(panelProps, state) => (
          <CollapsePanel
            {...panelProps}
            aria-disabled={state.disabled || undefined}
            open={state.open}
            heightVariable="--accordion-panel-height"
            onClosingWithFocus={focusTitle}
            takesTurns
          />
        )}
      >
        <div
          className={cn(
            // A flow root, so that no child's margin is left out of the height.
            'flow-root text-body-md wrap-anywhere motion-state empty:hidden',
            variant === 'tiles' ? 'px-5 pb-4.5' : 'px-4 pb-4',
          )}
        >
          {children}
        </div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}
