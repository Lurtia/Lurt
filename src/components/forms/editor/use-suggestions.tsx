'use client';

// What the list of `@` or `/` holds and which row the keys are on. The editor
// finds the trigger in its text; this says what to offer for it.

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { Avatar } from '../../data/avatar';
import type { MenuCommand } from './commands';
import type { EditorLabels } from './labels';
import { matchCommands, matchMentions } from './match';
import type { Suggestion } from './suggestion-menu';
import type { Trigger } from './triggers';
import type { EditorMention } from './types';

/** The most people the list shows at once, when it filters them itself. */
const MENTIONS_MAX = 8;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();

export interface SuggestionsOptions {
  /** What is typed, or `null` with no list asked for. */
  trigger: Trigger | null;
  mentions: readonly EditorMention[];
  filterMentions: boolean;
  onMentionQueryChange: ((query: string | null) => void) | undefined;
  mentionsLoading: boolean;
  commands: readonly MenuCommand[];
  labels: EditorLabels;
  onPickMention: (mention: EditorMention, trigger: Trigger) => void;
  onPickCommand: (command: MenuCommand, trigger: Trigger) => void;
}

/** A key press of the editor, a DOM event or React's. */
interface Key {
  key: string;
  shiftKey: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export function useSuggestions({
  trigger,
  mentions,
  filterMentions,
  onMentionQueryChange,
  mentionsLoading,
  commands,
  labels,
  onPickMention,
  onPickCommand,
}: SuggestionsOptions) {
  const listId = `${useId()}suggestions`;

  const kind = trigger?.kind;
  const query = trigger?.query ?? '';
  const loading = kind === 'mention' && mentionsLoading;

  const people = useMemo(
    () =>
      kind !== 'mention'
        ? []
        : filterMentions
          ? matchMentions(mentions, query).slice(0, MENTIONS_MAX)
          : [...mentions],
    [kind, mentions, query, filterMentions],
  );
  const found = useMemo(
    () => (kind === 'command' ? matchCommands(commands, query) : []),
    [kind, commands, query],
  );
  const items: Suggestion[] =
    kind === 'mention'
      ? people.map((mention) => ({
          key: mention.id,
          label: mention.label,
          description: mention.description,
          icon: mention.icon ?? <Avatar size="xs" initials={initials(mention.label)} />,
        }))
      : found.map((command) => ({
          key: command.id,
          label: command.label,
          hint: command.hint,
          icon: command.icon,
        }));

  // Escape hides the list of one `@` or `/`, until another is typed.
  const [dismissed, setDismissed] = useState<string>();
  const place = trigger ? `${trigger.kind}:${trigger.start}` : undefined;
  if (dismissed !== undefined && dismissed !== place) setDismissed(undefined);

  const open = Boolean(trigger) && dismissed !== place && (items.length > 0 || loading);

  // The first row, again with every change of what is typed.
  const [active, setActive] = useState<{ of: string; key: string }>();
  const asked = `${place} ${query}`;
  const activeKey = !open
    ? undefined
    : active?.of === asked && items.some((item) => item.key === active.key)
      ? active.key
      : items[0]?.key;
  const setActiveKey = (key: string) => setActive({ of: asked, key });

  // Kept while the list fades: its heading does not change on the way out.
  const [label, setLabel] = useState(labels.commands);
  const current = kind === 'mention' ? labels.people : labels.commands;
  if (open && label !== current) setLabel(current);

  const report = useRef(onMentionQueryChange);
  useLayoutEffect(() => {
    report.current = onMentionQueryChange;
  });
  const asking = kind === 'mention' && dismissed !== place ? query : null;
  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (reported.current === asking) return;
    reported.current = asking;
    report.current?.(asking);
  }, [asking]);

  const pick = (key: string) => {
    if (!trigger) return;
    if (trigger.kind === 'mention') {
      const mention = people.find((entry) => entry.id === key);
      if (mention) onPickMention(mention, trigger);
    } else {
      const command = found.find((entry) => entry.id === key);
      if (command) onPickCommand(command, trigger);
    }
  };

  /** Whether the list took the key. */
  const onKeyDown = (event: Key) => {
    if (!open) return false;
    if (event.key === 'Escape') {
      setDismissed(place);
    } else if (event.metaKey || event.ctrlKey || event.altKey) {
      return false;
    } else if (items.length === 0) {
      return false;
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (event.shiftKey) return false;
      const at = items.findIndex((item) => item.key === activeKey);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveKey(items[(at + step + items.length) % items.length]!.key);
    } else if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && activeKey) {
      pick(activeKey);
    } else {
      return false;
    }
    event.preventDefault();
    // A dialog around the editor must not close on this Escape.
    event.stopPropagation();
    return true;
  };

  return {
    /** The props of the `SuggestionMenu`, but for where it stands. */
    menu: {
      id: listId,
      open,
      items,
      loading,
      loadingLabel: labels.searching,
      label,
      activeKey,
      onActiveChange: setActiveKey,
      onPick: pick,
    },
    onKeyDown,
    /** Said by a live region as the list narrows. */
    announcement: !open ? '' : loading ? labels.searching : labels.suggestions(items.length),
  };
}
