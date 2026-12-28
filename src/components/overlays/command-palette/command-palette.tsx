'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Search } from 'lucide-react';
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { listRow, optionRow } from '../../forms/field/field-menu';
import { LoadingLine } from '../../forms/field/loading-line';
import { FoldRow } from '../../forms/select/fold-row';
import { OptionRows } from '../../forms/select/option-rows';
import type { Section, SelectOption } from '../../forms/select/options';
import { DialogSurface } from '../modal/dialog-surface';
import { useHotkey } from './use-hotkey';
import { useListHeight } from './use-list-height';

/** One row of the palette. */
export interface CommandPaletteCommand {
  /** Unique among all the commands, those of other groups included. */
  value: string;
  /** The text of the row, which the search looks through. */
  label: string;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /**
   * A key hint at the end, such as `⌘N`. It only shows the shortcut: listen for
   * the keys yourself. The highlighted row shows `↵` in its place.
   */
  shortcut?: ReactNode;
  /** More words the search finds the command by. */
  keywords?: readonly string[];
  /** Shown, but not to be run. @default false */
  disabled?: boolean;
  /** Runs the command, by Enter or a press. */
  onSelect?: () => void;
  /** Whether running it closes the palette. @default true */
  closeOnSelect?: boolean;
}

/** Commands under a heading. */
export interface CommandPaletteGroup {
  /** The heading above these commands. */
  label: string;
  /** A group without any is left out. */
  commands: readonly CommandPaletteCommand[];
}

/** Single commands, groups of them, or both. */
export type CommandPaletteCommands = ReadonlyArray<CommandPaletteCommand | CommandPaletteGroup>;

/**
 * Besides these, takes every prop of Base UI's `Dialog.Popup`, `ref` included;
 * they go on the panel.
 */
export interface CommandPaletteProps extends Omit<
  BaseDialog.Popup.Props,
  'className' | 'children' | 'onSelect'
> {
  /**
   * The commands, or groups of commands with a heading. While `loading`, keep
   * passing those of the last search until the next ones arrive.
   */
  commands: CommandPaletteCommands;
  /** Called with the command that is run, after its own `onSelect`. */
  onSelect?: (command: CommandPaletteCommand) => void;
  /** Whether the palette is open. */
  open?: boolean;
  /** Whether it is open at first. @default false */
  defaultOpen?: boolean;
  /** Called when the palette should open or close. */
  onOpenChange?: (open: boolean) => void;
  /** The text in the search field. */
  query?: string;
  /** The text each time the palette opens. @default '' */
  defaultQuery?: string;
  /**
   * Called with the new text as it is typed, and with `defaultQuery` once the
   * palette has closed.
   */
  onQueryChange?: (query: string) => void;
  /**
   * The keys that open and close the palette from anywhere on the page, such as
   * `mod+k` or `mod+shift+p`. `mod` is ⌘ on Apple devices and Ctrl elsewhere.
   * `false` listens for none. Nothing happens where something else has handled
   * the keys, or while another dialog has focus.
   * @default 'mod+k'
   */
  hotkey?: string | false;
  /** An element that opens the palette, such as a `Button`. */
  trigger?: ReactElement;
  /**
   * Whether the typed text keeps a command. By default its label or one of its
   * keywords contains the text, whatever the case and accents. Pass `null` where
   * `commands` already are the results of a search, such as one on a server.
   */
  filter?: ((command: CommandPaletteCommand, query: string) => boolean) | null;
  /** Results are on the way: a line runs along the search field. @default false */
  loading?: boolean;
  /** Told to screen readers when loading starts. @default 'Loading' */
  loadingLabel?: string;
  /** The name of the dialog and of the list. @default 'Command palette' */
  label?: string;
  /** The text of the empty search field, and its name. @default 'Type a command or search…' */
  placeholder?: string;
  /** The title when nothing matches. @default (query) => `No results for “${query}”` */
  emptyTitle?: (query: string) => string;
  /** The line under it, shown once something is typed. @default 'Try a shorter word.' */
  emptyDescription?: ReactNode;
  /** Shown while loading with no result to show yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  /**
   * Tells screen readers how many commands the typed text left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /** The name of the `esc` button, followed by its key. @default 'Close' */
  closeLabel?: string;
  /** The key that closes, as written on the button and in the footer. @default 'esc' */
  escapeKey?: string;
  /** After `↑↓` in the footer. @default 'to move' */
  moveHint?: ReactNode;
  /** After `↵` in the footer. @default 'to open' */
  openHint?: ReactNode;
  /** After `esc` in the footer. @default 'to close' */
  closeHint?: ReactNode;
  /** Where the palette is portalled to. @default document.body */
  container?: BaseDialog.Portal.Props['container'];
  /** Merged with the panel's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** The panel. */
  ref?: Ref<HTMLDivElement>;
}

const defaultEmptyTitle = (query: string) => (query ? `No results for “${query}”` : 'No results');
const results = (count: number) => (count === 1 ? '1 result' : `${count} results`);

const row = cn(optionRow, 'group/command shrink-0 gap-2.5 px-3.5 text-body-md');

const heading =
  'flex min-h-8 items-center px-3.5 pt-2 text-body-xs-semibold wrap-anywhere text-text-muted';

const hintKey = cn(
  'inline-flex h-6 items-center justify-center rounded-full bg-key px-2 font-sans text-label-2xs text-text-muted shadow-soft-1',
  'forced-colors:border forced-colors:border-[CanvasText]',
);

/** A single command and the groups, as sections of rows. */
function toCommandSections(commands: CommandPaletteCommands) {
  const sections: Section[] = [];
  for (const entry of commands) {
    if ('commands' in entry) {
      sections.push({ label: entry.label, options: [...entry.commands] });
      continue;
    }
    const last = sections.at(-1);
    if (last && last.label === undefined) last.options.push(entry);
    else sections.push({ label: undefined, options: [entry] });
  }
  return sections;
}

function CommandContent({ command }: { command: CommandPaletteCommand }) {
  const { icon, shortcut, label } = command;
  return (
    <>
      {icon ? (
        <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
      {/* The hint and ↵ share a place, so the label never moves. */}
      <span
        className={cn(
          'grid shrink-0 justify-items-end text-body-xs text-text-muted',
          'group-data-disabled/command:text-disabled-text',
          'forced-colors:group-data-disabled/command:text-[GrayText]',
        )}
      >
        {shortcut ? (
          // A key hint keeps its own direction: `⌘N` must not read `N⌘`.
          <span
            dir="auto"
            data-shortcut=""
            className={cn(
              'col-start-1 row-start-1 motion-fade',
              'group-data-highlighted/command:not-group-data-disabled/command:opacity-0',
            )}
          >
            {shortcut}
          </span>
        ) : null}
        <span
          aria-hidden
          data-enter-key=""
          className={cn(
            'col-start-1 row-start-1 min-w-3 text-end opacity-0 motion-fade',
            'group-data-highlighted/command:not-group-data-disabled/command:opacity-100',
          )}
        >
          ↵
        </span>
      </span>
    </>
  );
}

interface View {
  commands: CommandPaletteCommands;
  query: string;
  loading: boolean;
}

type ResultsProps = Pick<
  Required<CommandPaletteProps>,
  'label' | 'emptyTitle' | 'emptyDescription' | 'loadingMessage' | 'resultsMessage'
> & {
  view: View;
  sections: Section[];
  highlighted: { current: string | undefined };
  run: (command: CommandPaletteCommand) => void;
  open: boolean;
  viewport: { current: HTMLDivElement | null };
};

/** The list of results and what stands in for it. Mounted with the dialog. */
function Results({
  view,
  sections,
  highlighted,
  run,
  open,
  viewport,
  label,
  emptyTitle,
  emptyDescription,
  loadingMessage,
  resultsMessage,
}: ResultsProps) {
  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const now = view.loading ? 'loading' : 'empty';
  // The message on its way out keeps saying what it said.
  const [said, setSaid] = useState({ kind: now, query: view.query });
  if (count === 0 && (said.kind !== now || said.query !== view.query)) {
    setSaid({ kind: now, query: view.query });
  }

  useListHeight(
    viewport,
    JSON.stringify([sections.map((s) => [s.label, s.options.map((o) => o.value)]), now]),
  );

  const message = (
    <div aria-hidden data-command-message="">
      <Crossfade as="div" resize swapKey={said.kind}>
        {said.kind === 'loading' ? (
          <div className="p-8 text-center text-body-sm wrap-anywhere text-text-muted">
            {loadingMessage}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 p-8 text-center wrap-anywhere">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-row text-text-muted forced-colors:border">
              <Search className="size-5.5" />
            </span>
            <span className="max-w-full text-[0.9375rem] leading-4.5 font-semibold text-text">
              {emptyTitle(said.query)}
            </span>
            {said.query ? (
              <span className="max-w-full text-body-sm leading-4 text-text-muted">
                {emptyDescription}
              </span>
            ) : null}
          </div>
        )}
      </Crossfade>
    </div>
  );

  return (
    <>
      <div
        ref={(element) => {
          viewport.current = element;
        }}
        data-command-viewport=""
        // Reached with the arrows, not with Tab.
        tabIndex={-1}
        // The padding keeps a heading in view above the row scrolled to.
        className="min-h-0 shrink scroll-pt-9 scroll-pb-2 overflow-y-auto overscroll-contain px-3 pb-2 outline-hidden"
      >
        <FoldRow name="message" present={count === 0} className={listRow} ghost={message}>
          {message}
        </FoldRow>
        <Autocomplete.List
          aria-label={label}
          aria-busy={view.loading || undefined}
          className="flex flex-col"
        >
          <OptionRows
            sections={sections}
            shown={() => true}
            headingClassName={heading}
            render={(option) => {
              const command = option as CommandPaletteCommand;
              return (
                <Autocomplete.Item
                  value={command.value}
                  disabled={command.disabled ?? false}
                  onClick={() => run(command)}
                  className={row}
                >
                  <CommandContent command={command} />
                </Autocomplete.Item>
              );
            }}
            ghost={(option) => (
              <div
                className={row}
                data-highlighted={highlighted.current === option.value ? '' : undefined}
                data-disabled={option.disabled ? '' : undefined}
              >
                <CommandContent command={option as CommandPaletteCommand} />
              </div>
            )}
          />
        </Autocomplete.List>
      </div>
      <span role="status" aria-live="polite" data-command-results="" className="sr-only">
        {open && !view.loading
          ? count === 0
            ? emptyTitle(view.query)
            : view.query
              ? resultsMessage(count)
              : ''
          : ''}
      </span>
    </>
  );
}

/**
 * A dialog to search and run anything from the keyboard, opened with ⌘K or
 * Ctrl+K. Focus stays in the search field: the arrows, Home and End move the
 * highlight, Enter runs the highlighted command and Escape closes.
 *
 * Takes the commands as data. Render one of it, near the root of the app.
 */
export function CommandPalette({
  commands,
  onSelect,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  hotkey = 'mod+k',
  trigger,
  filter,
  loading = false,
  loadingLabel = 'Loading',
  label = 'Command palette',
  placeholder = 'Type a command or search…',
  emptyTitle = defaultEmptyTitle,
  emptyDescription = 'Try a shorter word.',
  loadingMessage = 'Searching…',
  resultsMessage = results,
  closeLabel = 'Close',
  escapeKey = 'esc',
  moveHint = 'to move',
  openHint = 'to open',
  closeHint = 'to close',
  container,
  className,
  ref,
  initialFocus,
  finalFocus,
  onFocus,
  ...popupProps
}: CommandPaletteProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = queryProp ?? ownQuery;

  const popup = useRef<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const opener = useRef<Element | null>(null);
  const highlighted = useRef<string | undefined>(undefined);

  const popupRef = useCallback(
    (element: HTMLDivElement | null) => {
      popup.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  const changeOpen = (next: boolean) => {
    if (next === open) return;
    setOwnOpen(next);
    onOpenChange?.(next);
  };
  useHotkey(hotkey, popup, () => changeOpen(!open));

  const changeQuery = (next: string) => {
    if (next === query) return;
    setOwnQuery(next);
    onQueryChange?.(next);
  };

  // A closing palette keeps what it showed: what a command changes does not
  // fold inside the fade.
  const now: View = { commands, query: query.trim(), loading };
  const [kept, setKept] = useState(now);
  if (
    open &&
    (kept.commands !== now.commands || kept.query !== now.query || kept.loading !== now.loading)
  ) {
    setKept(now);
  }
  const view = open ? now : kept;

  const { contains } = Autocomplete.useFilter();
  const matches = (option: SelectOption) => {
    const command = option as CommandPaletteCommand;
    if (view.query === '' || filter === null) return true;
    if (filter) return filter(command, view.query);
    return [command.label, ...(command.keywords ?? [])].some((text) => contains(text, view.query));
  };
  const found = toCommandSections(view.commands)
    .map((section) => ({ ...section, options: section.options.filter(matches) }))
    .filter((section) => section.options.length > 0);

  // With nothing new to show yet, the last results stay while it loads.
  const last = useRef<Section[]>([]);
  const sections = view.loading && found.length === 0 ? last.current : found;
  useLayoutEffect(() => {
    last.current = open ? sections : [];
  });

  const values = sections.flatMap((section) => section.options.map((option) => option.value));
  const signature = JSON.stringify(values);
  // The same list between renders: Base UI takes another one for new results.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => values, [signature]);

  const run = (command: CommandPaletteCommand) => {
    command.onSelect?.();
    onSelect?.(command);
    if (command.closeOnSelect !== false) changeOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const base = event as KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };
    if (event.nativeEvent.isComposing) return;
    // Base UI takes Home and End for the list, which is right for the keys alone:
    // with Shift they select the text.
    if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
      base.preventBaseUIHandler();
    } else if (event.key === ' ') {
      // Base UI would run the highlighted command from an empty field.
      base.preventBaseUIHandler();
    } else if (event.key === 'Enter' && event.repeat) {
      // Held on the button that opened the palette, it runs nothing.
      base.preventBaseUIHandler();
      event.preventDefault();
    }
  };

  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={(next, details) => {
        if (next) opener.current = details.trigger ?? null;
        // The second click of a double-click on the trigger lands outside.
        else if (details.reason === 'outside-press' && (details.event as MouseEvent).detail > 1) {
          details.cancel();
          return;
        }
        changeOpen(next);
      }}
      onOpenChangeComplete={(next) => {
        if (!next) changeQuery(defaultQuery);
      }}
    >
      {trigger ? <BaseDialog.Trigger render={trigger} /> : null}
      <DialogSurface
        aria-label={label}
        {...popupProps}
        ref={popupRef}
        opener={opener}
        container={container}
        initialFocus={initialFocus ?? input}
        finalFocus={finalFocus}
        onFocus={(event) => {
          onFocus?.(event);
          // A press on the footer, a heading or the scrollbar of the list gives
          // focus to what is around it: the keys stay with the field.
          if (!event.target.closest('input, button')) input.current?.focus({ preventScroll: true });
        }}
        className={cn(
          'w-110 overflow-clip rounded-2xl p-0 shadow-soft-6',
          // Near the top, so the search field stays put while the height changes.
          '[--palette-top:clamp(0px,8.75dvh_-_1rem,5rem)] mt-(--palette-top) self-start',
          'max-h-[max(15rem,min(35rem,100dvh_-_2rem_-_var(--palette-top)))]',
          className,
        )}
      >
        <Autocomplete.Root
          inline
          open
          mode="none"
          items={items}
          filter={null}
          value={query}
          onValueChange={(next, details) => {
            if (details.reason === 'input-change') changeQuery(next);
          }}
          autoHighlight="always"
          // Rows that fold away from under a resting pointer must not take the
          // highlight, and with it Enter, from what a search found.
          keepHighlight
          onItemHighlighted={(value) => {
            highlighted.current = value as string | undefined;
          }}
        >
          <div className="shrink-0 p-3">
            <div
              data-command-search=""
              className={cn(
                'relative flex h-12 items-center gap-3 rounded-full bg-row ps-4.5 pe-2.5',
                '[--field-loading-edge:0px]',
                // The fill that bounds it is dropped there, and the caret is all
                // the focus it shows otherwise.
                'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
                'forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-[Highlight]',
              )}
            >
              <Search aria-hidden className="size-4.5 shrink-0 text-text-muted" />
              <Autocomplete.Input
                ref={input}
                aria-label={placeholder}
                aria-busy={loading || undefined}
                placeholder={placeholder}
                enterKeyHint="go"
                onKeyDown={handleKeyDown}
                className="h-full w-0 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ellipsis text-text outline-none field-text-motion"
              />
              <BaseDialog.Close
                aria-label={`${closeLabel}, ${escapeKey}`}
                className={cn(
                  'relative inline-flex h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-key px-2.5 touch-target',
                  'text-label-xs text-text-muted outline-hidden motion-state',
                  'hover:text-text focus-visible:shadow-focus-accent',
                  'forced-colors:border forced-colors:border-[CanvasText]',
                )}
              >
                <bdi>{escapeKey}</bdi>
              </BaseDialog.Close>
              <LoadingLine loading={loading} label={loadingLabel} />
            </div>
          </div>
          <Results
            view={view}
            sections={sections}
            highlighted={highlighted}
            run={run}
            open={open}
            viewport={viewport}
            label={label}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            loadingMessage={loadingMessage}
            resultsMessage={resultsMessage}
          />
        </Autocomplete.Root>
        {/* Keys for those who can see them; screen readers know a combobox. */}
        <div
          aria-hidden
          data-command-footer=""
          className="flex min-h-12 shrink-0 flex-wrap content-center items-center gap-x-4 gap-y-1 px-5 py-2 text-body-xs text-text-muted"
        >
          <span className="flex items-center gap-1.5">
            <kbd dir="ltr" className={hintKey}>
              ↑↓
            </kbd>
            {moveHint}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className={hintKey}>↵</kbd>
            {openHint}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className={hintKey}>
              <bdi>{escapeKey}</bdi>
            </kbd>
            {closeHint}
          </span>
        </div>
      </DialogSurface>
    </BaseDialog.Root>
  );
}
