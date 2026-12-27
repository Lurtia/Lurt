'use client';

import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { createContext, useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { useListKey, useListMotion } from '../internal/list-motion';

export type AccordionVariant = 'tiles' | 'plain';

const VariantContext = createContext<AccordionVariant>('tiles');

export interface AccordionProps<Value = unknown> extends Omit<
  BaseAccordion.Root.Props<Value>,
  'className'
> {
  className?: string;
  /** Rows are tiles, or plain with dividers on one card. @default 'tiles' */
  variant?: AccordionVariant;
}

/** One section open at a time; pass `multiple` for more. Give the items a `key` and a `value`. */
export function Accordion<Value = unknown>({
  className,
  variant = 'tiles',
  children,
  ...props
}: AccordionProps<Value>) {
  const list = useListMotion<HTMLDivElement>(children, { gap: variant === 'tiles' ? 2 : 0 });
  return (
    <VariantContext.Provider value={variant}>
      <BaseAccordion.Root
        {...props}
        ref={list.ref}
        className={cn(
          'relative flex w-full flex-col',
          variant === 'tiles' ? 'gap-0.5' : 'rounded-xl bg-surface-raised p-2 shadow-soft-4',
          className,
        )}
      >
        {list.children}
      </BaseAccordion.Root>
    </VariantContext.Provider>
  );
}

const itemStyles: Record<AccordionVariant, string> = {
  tiles: cn(
    'motion-tile rounded-[6px] bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
    'not-data-disabled:has-[>h3>button:hover]:bg-row-hover',
    'has-[>h3>button:focus-visible]:shadow-[inset_0_0_0_2px_var(--lurt-focus-ring)]',
  ),
  // The line between two items.
  plain:
    'group/item not-last:pb-px after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-divider last:after:hidden',
};

const triggerStyles: Record<AccordionVariant, string> = {
  tiles: 'min-h-14 pr-4 pl-5 motion-state',
  // Its hover tile keeps 2px from the line, as in the simple table.
  plain: cn(
    'my-0.5 min-h-13 rounded-[6px] px-4 not-data-disabled:hover:bg-surface-hover',
    'focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-focus-ring)]',
    // The outer tiles are concentric with the card: its 24px radius less the 8px
    // to its edge, so they drop their margin on that side and keep the item's
    // height. An open last item ends in its answer, so its title keeps the small
    // corners there.
    'group-first/item:mt-0 group-first/item:min-h-13.5 group-last/item:mb-0 group-last/item:min-h-13.5',
    'group-first/item:rounded-t-[16px] group-last/item:not-data-panel-open:rounded-b-[16px]',
    'motion-tile',
  ),
};

export interface AccordionItemProps extends Omit<BaseAccordion.Item.Props, 'className' | 'title'> {
  className?: string;
  title: ReactNode;
  /** The answer, shown while the item is open. */
  children?: ReactNode;
}

export function AccordionItem({ className, title, children, ...props }: AccordionItemProps) {
  const variant = useContext(VariantContext);
  const listKey = useListKey();
  return (
    <BaseAccordion.Item
      data-list-key={listKey}
      {...props}
      className={cn('relative', itemStyles[variant], className)}
    >
      <BaseAccordion.Header className="flex">
        <BaseAccordion.Trigger
          data-slot="accordion-trigger"
          className={cn(
            'group/trigger flex w-full cursor-pointer items-center gap-3 py-2 text-left text-label-lg font-semibold text-text outline-hidden',
            'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
            triggerStyles[variant],
          )}
        >
          <span className="min-w-0 flex-1">{title}</span>
          {variant === 'tiles' ? (
            <ChevronDown
              aria-hidden
              className="size-[18px] shrink-0 text-text-muted motion-state group-data-disabled/trigger:text-disabled-text group-data-panel-open/trigger:rotate-180 group-data-panel-open/trigger:not-group-data-disabled/trigger:text-accent"
            />
          ) : (
            // Plus and minus cross-fade in one spot.
            <span
              aria-hidden
              className="grid size-[18px] shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-[18px]"
            >
              <span className="text-text-muted motion-swap group-data-disabled/trigger:text-disabled-text group-data-panel-open/trigger:scale-60 group-data-panel-open/trigger:opacity-0">
                <Plus />
              </span>
              <span className="scale-60 text-accent opacity-0 motion-swap group-data-disabled/trigger:text-disabled-text group-data-panel-open/trigger:scale-100 group-data-panel-open/trigger:opacity-100">
                <Minus />
              </span>
            </span>
          )}
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel className="motion-collapse">
        <div
          className={cn(
            'text-body-md',
            variant === 'tiles' ? 'px-5 pb-[18px]' : 'px-4 pb-3.5',
            props.disabled ? 'text-disabled-text' : 'text-text-muted',
          )}
        >
          {children}
        </div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}
