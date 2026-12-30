'use client';

// What Tag and PersonTag share: the pill, its X and how it closes.

import { Button as BaseButton } from '@base-ui/react/button';
import { X } from 'lucide-react';
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefCallback,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { TagGroupContext, useTagGroupItem } from './tag-group-context';
import { useCollapse } from './use-collapse';

export type TagSize = 'sm' | 'md' | 'lg';

export interface TagBaseProps extends Omit<ComponentProps<'span'>, 'children'> {
  /**
   * Shows the X that removes the tag. Without it the tag is a plain label.
   * @default true with `onOpenChange`, false without it
   */
  removable?: boolean;
  /** Turns the X off and greys the tag. */
  disabled?: boolean;
  /**
   * Whether the tag is shown. Change this, or remove the tag from a `TagGroup`,
   * rather than unmounting it, so that it can animate out.
   */
  open?: boolean;
  /** Whether it is shown at first, when `open` is not set. @default true */
  defaultOpen?: boolean;
  /** Called with `false` when the X is pressed. Giving it makes the tag removable. */
  onOpenChange?: (open: boolean) => void;
  /**
   * What the X does, said before the tag's text in its accessible name, such as
   * "Remove Design". @default 'Remove'
   */
  removeLabel?: string;
}

// The slot is as big as the icon; the button in it reaches 24×24.
const slot: Record<TagSize, { box: string; target: string }> = {
  sm: { box: 'size-3', target: '-inset-1.5' },
  md: { box: 'size-3.5', target: '-inset-[5px]' },
  lg: { box: 'size-4', target: '-inset-1' },
};

export interface TagPillProps extends TagBaseProps {
  size: TagSize;
  /** Before the label, with the id the X takes its name from. */
  leading?: ReactNode;
  renderLabel: (id: string) => ReactNode;
}

export function TagPill({
  size,
  leading,
  renderLabel,
  disabled = false,
  open,
  defaultOpen = true,
  onOpenChange,
  removable = onOpenChange !== undefined,
  removeLabel = 'Remove',
  ref,
  ...props
}: TagPillProps) {
  const item = useTagGroupItem();
  const [state, setState] = useState(() => ({ open: defaultOpen, revision: item?.revision }));
  // Removed and brought back in a group before it had left: it is open again.
  if (item && state.revision !== item.revision) {
    setState({ open: defaultOpen, revision: item.revision });
  }
  const shown = open ?? state.open;

  const report = item?.report;
  const wasShown = useRef(shown);
  useLayoutEffect(() => {
    if (shown) wasShown.current = true;
    report?.(shown ? 'shown' : wasShown.current ? 'leaving' : 'gone');
  }, [report, shown]);

  const { mounted, ref: collapse } = useCollapse(shown, !item);
  const setRefs = useCallback<RefCallback<HTMLSpanElement>>(
    (element) => {
      collapse.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref, collapse],
  );

  const id = useId();
  const labelId = `${id}label`;
  const buttonId = `${id}remove`;

  if (!mounted) return null;

  const remove = () => {
    if (open === undefined) setState((current) => ({ ...current, open: false }));
    onOpenChange?.(false);
  };

  return (
    // What is inside a tag is not an item of the group.
    <TagGroupContext.Provider value={null}>
      <span
        data-slot="tag"
        aria-disabled={disabled || undefined}
        {...props}
        data-disabled={disabled ? '' : undefined}
        data-removable={removable ? '' : undefined}
        ref={setRefs}
      >
        {leading}
        {renderLabel(labelId)}
        <Presence present={removable}>
          <span className={cn('relative block shrink-0 motion-tag-slot', slot[size].box)}>
            <BaseButton
              id={buttonId}
              aria-label={removeLabel}
              aria-labelledby={`${buttonId} ${labelId}`}
              disabled={disabled}
              onClick={remove}
              className={cn(
                'absolute grid cursor-pointer place-items-center rounded-control outline-none touch-target',
                'data-disabled:cursor-not-allowed',
                slot[size].target,
              )}
            >
              <X aria-hidden className={slot[size].box} />
            </BaseButton>
          </span>
        </Presence>
      </span>
    </TagGroupContext.Provider>
  );
}
