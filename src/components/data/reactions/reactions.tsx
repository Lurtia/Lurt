'use client';

import { SmilePlus } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

import { cn } from '../../../lib/cn';
import { forcedColorsEdge } from '../../forms/choice/forced-colors-edge';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays/popover/popover';
import { Tooltip } from '../../overlays/tooltip/tooltip';
import { EmojiPicker, type EmojiPickerLabels } from '../emoji-picker/emoji-picker';
import type { Emoji } from '../emoji-picker/emojis';
import { CrossFade } from '../internal/cross-fade';
import { TagGroup, type TagGroupProps } from '../tag/tag-group';
import { useHeldNames } from './use-held-names';

/** Everyone's reaction with one emoji. */
export interface Reaction {
  emoji: string;
  /** How many have reacted with it, the current user included. */
  count: number;
  /** Whether the current user is one of them. */
  reacted?: boolean;
  /**
   * Their names, shown in a tooltip and said to a screen reader. On a touch
   * screen a long press shows them.
   */
  users?: readonly string[];
}

/** What the current user did. */
export interface ReactionChange {
  emoji: string;
  action: 'add' | 'remove';
}

/** What `Reactions` says. Each one given replaces the English one. */
export interface ReactionsLabels {
  /** Names the row. */
  group: string;
  /** Names the button that opens the emoji picker, and the picker. */
  add: string;
  /** Who reacted, from their names. */
  names: (users: readonly string[]) => string;
  /** Names the button of one emoji; `names` is empty where no names are known. */
  reaction: (emoji: string, count: number, names: string) => string;
  /** What the emoji picker says. */
  picker?: Partial<EmojiPickerLabels>;
}

const english: ReactionsLabels = {
  group: 'Reactions',
  add: 'Add reaction',
  names: (users) => new Intl.ListFormat('en').format(users),
  reaction: (emoji, count, names) => (names ? `${emoji} ${count}: ${names}` : `${emoji} ${count}`),
};

export interface ReactionsProps extends Omit<TagGroupProps, 'children' | 'defaultValue' | 'role'> {
  /** The reactions, one per emoji, in the order they are shown. */
  value?: readonly Reaction[];
  /**
   * The reactions to start with, uncontrolled.
   * @default []
   */
  defaultValue?: readonly Reaction[];
  /**
   * Called when the current user adds or takes back a reaction, with every
   * reaction as it is then and what was done.
   */
  onValueChange?: (value: Reaction[], change: ReactionChange) => void;
  /** Shows the reactions, without a way to change them. */
  readOnly?: boolean;
  disabled?: boolean;
  /**
   * The current user's name, as it is among `users`: added to them and taken out
   * as the user reacts.
   * @default 'You'
   */
  currentUser?: string;
  /** The emoji the picker offers, in place of its own. */
  emojis?: readonly Emoji[];
  /** Replaces what the row says, such as in another language. */
  labels?: Partial<ReactionsLabels>;
}

/** The row after the current user has added or taken back one emoji. */
function toggled(
  reactions: readonly Reaction[],
  { emoji, action }: ReactionChange,
  user: string,
): Reaction[] {
  const add = action === 'add';
  if (!reactions.some((reaction) => reaction.emoji === emoji)) {
    return [...reactions, { emoji, count: 1, reacted: true, users: [user] }];
  }
  return reactions.flatMap((reaction) => {
    if (reaction.emoji !== emoji) return [reaction];
    const count = reaction.count + (add ? 1 : -1);
    if (count < 1) return [];
    const others = reaction.users?.filter((name) => name !== user);
    return [
      { ...reaction, count, reacted: add, users: others && (add ? [...others, user] : others) },
    ];
  });
}

const pill = cn(
  'relative flex h-6.5 shrink-0 items-center rounded-control border border-transparent motion-state touch-target',
  'outline-hidden focus-visible:shadow-focus-accent',
  // Its border is the edge there.
  forcedColorsEdge,
  // A long press is for the names, not for selecting the count.
  'select-none [-webkit-touch-callout:none]',
);

/** The hover and press of a pill that is not one the user has reacted with. */
const plain = 'cursor-pointer hover:bg-row-hover hover:text-text active:bg-surface-pressed';

/**
 * A row of emoji reactions with their counts. Pressing one adds the current
 * user's own or takes it back; the last button picks another emoji.
 */
export function Reactions({
  value,
  defaultValue = [],
  onValueChange,
  readOnly,
  disabled,
  currentUser = 'You',
  emojis,
  labels,
  className,
  ...props
}: ReactionsProps) {
  const text = { ...english, ...labels };
  const [inner, setInner] = useState(defaultValue);
  const reactions = value ?? inner;
  const [open, setOpen] = useState(false);
  // Nothing left to pick for, and no picker to open again once there is.
  if (open && (disabled || readOnly)) setOpen(false);
  const names = useHeldNames();
  // For a pill on its way out, whose handlers are of an earlier render.
  const latest = useRef(reactions);
  useLayoutEffect(() => {
    latest.current = reactions;
  });

  const change = (what: ReactionChange) => {
    const next = toggled(latest.current, what, currentUser);
    // A controlled row is what its parent shows: a press before the answer asks
    // for the same change again, not for the one that would take it back.
    if (value === undefined) {
      latest.current = next;
      setInner(next);
    }
    onValueChange?.(next, what);
  };

  const press = (emoji: string) => {
    const reaction = latest.current.find((each) => each.emoji === emoji);
    if (!reaction || readOnly || disabled) return;
    change({ emoji, action: reaction.reacted ? 'remove' : 'add' });
  };

  const pick = (emoji: string) => {
    setOpen(false);
    // Picking what one has already reacted with takes nothing back.
    if (latest.current.find((each) => each.emoji === emoji)?.reacted) return;
    change({ emoji, action: 'add' });
  };

  return (
    <TagGroup aria-label={text.group} {...props} role="group" className={cn('gap-1', className)}>
      {reactions.map(({ emoji, count, reacted = false, users }) => {
        const who = users?.length ? text.names(users) : '';
        return (
          <Tooltip
            key={emoji}
            label={who}
            open={names.held === emoji || undefined}
            onOpenChange={(next, details) => {
              if (next || names.held !== emoji) return;
              // The click that ends the long press would close them at once.
              if (details.reason === 'trigger-press') details.cancel();
              else names.release();
            }}
          >
            <button
              type="button"
              data-slot="reaction"
              aria-pressed={reacted}
              // Still focusable when read-only, for the names in the tooltip.
              aria-disabled={readOnly || undefined}
              disabled={disabled}
              aria-label={text.reaction(emoji, count, who)}
              {...names.bind(emoji, Boolean(who))}
              onClick={(event) => {
                if (!names.endsLongPress(event)) press(emoji);
              }}
              className={cn(
                pill,
                'gap-1 ps-[calc(--spacing(2)-1px)] pe-[calc(--spacing(2)+1px)]',
                disabled
                  ? 'cursor-not-allowed bg-disabled-bg text-disabled-text forced-colors:text-[GrayText]'
                  : reacted
                    ? 'bg-accent-soft text-accent'
                    : 'bg-row text-text-muted',
                !disabled &&
                  !readOnly &&
                  (reacted
                    ? 'cursor-pointer hover:bg-accent-soft-hover hover:text-accent-hover active:bg-accent-soft-pressed'
                    : plain),
                reacted &&
                  !disabled &&
                  'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
              )}
            >
              <span className="text-[13px] leading-none">{emoji}</span>
              <CrossFade inline id={String(count)} className="h-4">
                <span className="text-body-xs-semibold tabular-nums">{count}</span>
              </CrossFade>
            </button>
          </Tooltip>
        );
      })}
      {readOnly ? null : (
        <Popover key="add" open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            disabled={disabled}
            aria-label={text.add}
            data-slot="reaction-add"
            className={cn(
              pill,
              'w-8.5 justify-center',
              disabled
                ? 'cursor-not-allowed bg-disabled-bg text-disabled-text forced-colors:text-[GrayText]'
                : cn('bg-row text-text-muted data-popup-open:bg-row-hover', plain),
            )}
          >
            <SmilePlus aria-hidden className="size-4" />
          </PopoverTrigger>
          <PopoverContent arrow={false} align="start" aria-label={text.add} className="w-auto p-3">
            <EmojiPicker emojis={emojis} labels={text.picker} onSelect={pick} />
          </PopoverContent>
        </Popover>
      )}
    </TagGroup>
  );
}
