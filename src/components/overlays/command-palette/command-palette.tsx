'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { createChangeEventDetails } from '@base-ui/react/internals/createBaseUIEventDetails';
import type { BaseUIChangeEventDetails } from '@base-ui/react/types';
import { ChevronRight, Search, X } from 'lucide-react';
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { BeforeUpdate } from '../../../lib/before-update';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { listRow, optionRow } from '../../forms/field/field-menu';
import { LoadingLine } from '../../forms/field/loading-line';
import { FoldRow } from '../../forms/select/fold-row';
import { OptionRows } from '../../forms/select/option-rows';
import type { Section, SelectOption } from '../../forms/select/options';
import { DialogSurface } from '../modal/dialog-surface';
import { useSheetOnPhones } from '../sheet/sheet-on-phones';
import { RowDetail } from '../row-detail';
import { HighlightedText } from './highlighted-text';
import { keyShortcutsOf } from './key-shortcuts';
import { matchRanges, type CommandPaletteMatch } from './match-ranges';
import { useHotkey } from './use-hotkey';
import { useListHeight } from './use-list-height';
import { useStepMotion } from './use-step-motion';

/** One row of the palette. */
export interface CommandPaletteCommand {
  /** Unique among all the commands, those of other groups included. */
  value: string;
  /** The text of the row, which the search looks through. */
  label: string;
  /**
   * A short ID before the label, such as an issue key: `WEB-42`. The search
   * looks through it too.
   */
  identifier?: string;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /**
   * A key hint at the end, such as `⌘N`. It only shows the shortcut: listen for
   * the keys yourself. The highlighted row shows `↵` in its place.
   */
  shortcut?: ReactNode;
  /**
   * The keys of `shortcut` for screen readers, as `aria-keyshortcuts` takes
   * them, such as `Meta+N`.
   * @default what `shortcut` says, when it is modifiers and one key: `⌘N`, `Ctrl+K`, `C`
   */
  keyShortcuts?: string;
  /** More words the search finds the command by. */
  keywords?: readonly string[];
  /** A second line under the label. The search does not look through it. */
  description?: string;
  /**
   * Why the command cannot be run now, such as `Needs a connection`. The row
   * looks disabled but takes the highlight, and the reason shows in the place of
   * the description. Wins over `disabled`.
   */
  unavailable?: string;
  /** Shown, but not to be run. @default false */
  disabled?: boolean;
  /**
   * The `value` of the step, among `steps`, that running the command goes to.
   * The palette then stays open.
   */
  step?: string;
  /**
   * The parts of the label to mark, in order, such as those a search on a server
   * matched. By default, where the typed text is found.
   */
  labelMatches?: readonly CommandPaletteMatch[];
  /** The same for `description`. */
  descriptionMatches?: readonly CommandPaletteMatch[];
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

/**
 * How the heading of a group looks: a small muted caption, as in the design, or
 * a darker, larger title.
 */
export type CommandPaletteGroupLabelVariant = 'caption' | 'title';

/** Single commands, groups of them, or both. */
export type CommandPaletteCommands = ReadonlyArray<CommandPaletteCommand | CommandPaletteGroup>;

/** A list of commands of its own, that a command leads to. */
export interface CommandPaletteStep {
  /** What a command's `step` and `path` name it by. */
  value: string;
  /** Says where the palette is, in the chip beside the search field. */
  label: string;
  commands: CommandPaletteCommands;
  /** The text of the empty search field in this step. @default the palette's `placeholder` */
  placeholder?: string;
  /** As the palette's `filter`, for this step. @default the palette's `filter` */
  filter?: ((command: CommandPaletteCommand, query: string) => boolean) | null;
}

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
  /** The look of the headings of groups. @default 'caption' */
  groupLabelVariant?: CommandPaletteGroupLabelVariant;
  /** Merged with the classes of each heading; a conflicting class wins. */
  groupLabelClassName?: string;
  /** Draws a line between one group and the next. @default false */
  dividers?: boolean;
  /** The steps that commands lead to. */
  steps?: readonly CommandPaletteStep[];
  /**
   * The steps the palette has gone through, the one it shows last. Empty is
   * `commands`. A palette that opens with a path starts there: Escape closes it,
   * and there is nothing to go back to.
   */
  path?: readonly string[];
  /** The path each time the palette opens. @default [] */
  defaultPath?: readonly string[];
  /**
   * Called with the new path as a command is run or a step is left, and with
   * `defaultPath` once the palette has closed.
   */
  onPathChange?: (path: string[]) => void;
  /** The name of the button that goes back a step. @default (step) => `${step}, back` */
  backLabel?: (step: string) => string;
  /** After `esc` in the footer while there is a step to go back to. @default 'to go back' */
  backHint?: ReactNode;
  /** Marks what the typed text matched in labels and descriptions. @default true */
  highlightMatches?: boolean;
  /** Called with the command that is run, after its own `onSelect`. */
  onSelect?: (command: CommandPaletteCommand) => void;
  /** Whether the palette is open. */
  open?: boolean;
  /** Whether it is open at first. @default false */
  defaultOpen?: boolean;
  /**
   * Called when the palette should open or close. The reason is `'item-press'`
   * where running a command closes it, and `'none'` for `hotkey`.
   * `eventDetails.cancel()` refuses it.
   */
  onOpenChange?: (
    open: boolean,
    eventDetails: BaseUIChangeEventDetails<BaseDialog.Root.ChangeEventReason | 'item-press'>,
  ) => void;
  /**
   * Called once the palette has finished opening or closing, its animation over.
   * On closing, the query and the path are on their way back to their defaults,
   * and focus moved from here stays where you put it.
   */
  onOpenChangeComplete?: (open: boolean) => void;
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
   * Whether the typed text keeps a command. By default its label, its
   * identifier or one of its keywords contains the text, whatever the case and
   * accents. Pass `null` where `commands` already are the results of a search,
   * such as one on a server.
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
  /**
   * The name of the close button, followed by its key. On a touch screen the
   * button is an X and this is its whole name, and the footer of key hints is
   * left out. @default 'Close'
   */
  closeLabel?: string;
  /** The key that closes, as written on the button and in the footer. @default 'esc' */
  escapeKeyLabel?: string;
  /** After `↑↓` in the footer. @default 'to move' */
  moveHint?: ReactNode;
  /** After `↵` in the footer. @default 'to open' */
  openHint?: ReactNode;
  /** After `esc` in the footer. @default 'to close' */
  closeHint?: ReactNode;
  /**
   * On a screen narrower than 40rem, the palette comes up as a sheet from the bottom edge
   * over a dimmed page.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** Where the palette is portalled to. @default document.body */
  container?: BaseDialog.Portal.Props['container'];
  /** Merged with the panel's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** The panel. */
  ref?: Ref<HTMLDivElement>;
}

const defaultEmptyTitle = (query: string) => (query ? `No results for “${query}”` : 'No results');
const results = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const back = (step: string) => `${step}, back`;
const noPath: readonly string[] = [];

const coarse = '(pointer: coarse)';

function watchPointer(changed: () => void) {
  const query = window.matchMedia?.(coarse);
  query?.addEventListener('change', changed);
  return () => query?.removeEventListener('change', changed);
}

/** Whether the screen is touched, as on a phone: there is no Escape to press. */
const useTouchScreen = () =>
  useSyncExternalStore(
    watchPointer,
    () => window.matchMedia?.(coarse).matches ?? false,
    () => false,
  );

const row = cn(
  optionRow,
  'group/command shrink-0 gap-2.5 px-3.5 text-body-md',
  // Blocked with a reason, it is still where the keyboard is.
  'data-unavailable:data-highlighted:bg-surface-hover',
);

const heading =
  'flex min-h-8 items-center px-3.5 pt-2 text-body-xs-semibold wrap-anywhere text-text-muted';

const hintKey = cn(
  'inline-flex h-6 items-center justify-center rounded-control bg-key px-2 font-sans text-label-2xs text-text-muted shadow-soft-1',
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

function CommandContent({
  command,
  query,
  highlight,
  detailId,
}: {
  command: CommandPaletteCommand;
  query: string;
  highlight: boolean;
  /** Missing on the picture of a row that leaves. */
  detailId?: string | undefined;
}) {
  const { icon, identifier, shortcut, label, description, unavailable, step } = command;
  const keys = keysOf(command);
  const marked = (text: string, ranges: readonly CommandPaletteMatch[] | undefined) => (
    <HighlightedText text={text} ranges={highlight ? (ranges ?? matchRanges(text, query)) : []} />
  );
  return (
    <>
      {icon ? (
        <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      {identifier ? (
        <>
          {/* A key keeps its own order: `WEB-42` must not turn around. */}
          <bdi
            dir="ltr"
            data-identifier=""
            className={cn(
              'max-w-32 shrink-0 font-mono text-code-sm wrap-anywhere text-text-muted',
              'group-data-disabled/command:text-disabled-text',
              'forced-colors:group-data-disabled/command:text-[GrayText]',
            )}
          >
            {marked(identifier, undefined)}
          </bdi>{' '}
        </>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="wrap-anywhere">{marked(label, command.labelMatches)}</span>
        <RowDetail
          id={detailId}
          text={unavailable || description}
          reason={Boolean(unavailable)}
          render={(text) => marked(text, command.descriptionMatches)}
        />
      </span>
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
            // Said as the keys of the option instead, not as part of its name.
            aria-hidden={keys ? true : undefined}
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
      {step !== undefined ? (
        // It leads on rather than does something.
        <ChevronRight
          aria-hidden
          data-step-mark=""
          className={cn(
            '-ms-1 size-4 shrink-0 text-text-muted rtl:rotate-180',
            'group-data-disabled/command:text-disabled-text',
            'forced-colors:group-data-disabled/command:text-[GrayText]',
          )}
        />
      ) : null}
    </>
  );
}

/** What `aria-keyshortcuts` says for the shortcut a row shows. */
function keysOf({ shortcut, keyShortcuts }: CommandPaletteCommand) {
  if (!shortcut) return undefined;
  return keyShortcuts ?? (typeof shortcut === 'string' ? keyShortcutsOf(shortcut) : undefined);
}

/** One command. Its own component, for the id of its second line. */
function CommandRow({
  command,
  query,
  highlight,
  run,
}: {
  command: CommandPaletteCommand;
  query: string;
  highlight: boolean;
  run: (command: CommandPaletteCommand, event: MouseEvent) => void;
}) {
  const detailId = useId();
  const { unavailable, description, disabled = false } = command;
  const blocked = Boolean(unavailable);
  return (
    <Autocomplete.Item
      value={command.value}
      // Disabled by Base UI, it could not take the highlight and be read out.
      disabled={blocked ? false : disabled}
      {...(blocked && { 'aria-disabled': true, 'data-disabled': '', 'data-unavailable': '' })}
      aria-describedby={unavailable || description ? detailId : undefined}
      aria-keyshortcuts={keysOf(command)}
      onClick={(event) => run(command, event.nativeEvent)}
      className={row}
    >
      <CommandContent command={command} query={query} highlight={highlight} detailId={detailId} />
    </Autocomplete.Item>
  );
}

interface View {
  commands: CommandPaletteCommands;
  query: string;
  loading: boolean;
  step: CommandPaletteStep | undefined;
  /** How many steps deep it is: tells one step from another, and on from back. */
  depth: number;
}

type ResultsProps = Pick<
  Required<CommandPaletteProps>,
  'label' | 'emptyTitle' | 'emptyDescription' | 'loadingMessage' | 'resultsMessage'
> & {
  view: View;
  sections: Section[];
  highlighted: { current: string | undefined };
  run: (command: CommandPaletteCommand, event: MouseEvent) => void;
  open: boolean;
  viewport: { current: HTMLDivElement | null };
  highlight: boolean;
  headingClassName: string;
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
  highlight,
  headingClassName,
}: ResultsProps) {
  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const now = view.loading ? 'loading' : 'empty';
  // The message on its way out keeps saying what it said.
  const [said, setSaid] = useState({ kind: now, query: view.query });
  if (count === 0 && (said.kind !== now || said.query !== view.query)) {
    setSaid({ kind: now, query: view.query });
  }

  const stepKey = view.step?.value ?? '';
  useListHeight(
    viewport,
    JSON.stringify([stepKey, sections.map((s) => [s.label, s.options.map((o) => o.value)]), now]),
  );
  const { list, take } = useStepMotion(stepKey, view.depth);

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
      <BeforeUpdate take={take} />
      <div
        ref={(element) => {
          viewport.current = element;
        }}
        data-command-viewport=""
        // Reached with the arrows, not with Tab.
        tabIndex={-1}
        // The padding keeps a heading in view above the row scrolled to.
        className="relative min-h-0 shrink scroll-pt-9 scroll-pb-2 overflow-y-auto overscroll-contain px-3 pb-2 outline-none data-stepping:overflow-hidden"
      >
        <FoldRow name="message" present={count === 0} className={listRow} ghost={message}>
          {message}
        </FoldRow>
        <Autocomplete.List
          ref={list}
          aria-label={view.step?.label ?? label}
          aria-busy={view.loading || undefined}
          className="flex flex-col"
        >
          {/* A step brings a list of its own: its rows do not fold in among the last. */}
          <OptionRows
            key={stepKey}
            sections={sections}
            shown={() => true}
            headingClassName={headingClassName}
            render={(option) => (
              <CommandRow
                command={option as CommandPaletteCommand}
                query={view.query}
                highlight={highlight}
                run={run}
              />
            )}
            ghost={(option) => {
              const command = option as CommandPaletteCommand;
              const blocked = Boolean(command.unavailable);
              return (
                <div
                  className={row}
                  data-highlighted={highlighted.current === command.value ? '' : undefined}
                  data-disabled={blocked || command.disabled ? '' : undefined}
                  data-unavailable={blocked ? '' : undefined}
                >
                  <CommandContent command={command} query={view.query} highlight={highlight} />
                </div>
              );
            }}
          />
        </Autocomplete.List>
      </div>
      <span role="status" aria-live="polite" data-command-results="" className="sr-only">
        {open && !view.loading
          ? count === 0
            ? emptyTitle(view.query)
            : view.query
              ? resultsMessage(count)
              : // Says where it has come to, which the chip shows the eye.
                (view.step?.label ?? '')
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
  onOpenChangeComplete,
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
  escapeKeyLabel = 'esc',
  moveHint = 'to move',
  openHint = 'to open',
  closeHint = 'to close',
  steps,
  path: pathProp,
  defaultPath = noPath,
  onPathChange,
  backLabel = back,
  backHint = 'to go back',
  highlightMatches = true,
  groupLabelVariant = 'caption',
  groupLabelClassName,
  dividers = false,
  container,
  sheetOnPhones,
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
  const [ownPath, setOwnPath] = useState(defaultPath);
  const path = pathProp ?? ownPath;
  // How deep it was when it opened: there is no going back past that.
  const [start, setStart] = useState({ open, depth: path.length });
  if (start.open !== open) setStart({ open, depth: open ? path.length : start.depth });
  const depth = open && !start.open ? path.length : start.depth;
  const step = steps?.find((entry) => entry.value === path.at(-1));
  const canGoBack = step !== undefined && path.length > depth;

  const popup = useRef<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const opener = useRef<Element | null>(null);
  const highlighted = useRef<string | undefined>(undefined);

  const sheet = useSheetOnPhones(sheetOnPhones);
  const touch = useTouchScreen();
  const popupRef = useCallback(
    (element: HTMLDivElement | null) => {
      popup.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  const changeOpen = (
    next: boolean,
    details: Parameters<NonNullable<typeof onOpenChange>>[1],
  ) => {
    if (next === open) return;
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  };
  useHotkey(hotkey, popup, (event) =>
    changeOpen(!open, createChangeEventDetails('none', event)),
  );

  const changeQuery = (next: string) => {
    if (next === query) return;
    setOwnQuery(next);
    onQueryChange?.(next);
  };

  const changePath = (next: readonly string[]) => {
    if (next.length === path.length && next.every((value, index) => value === path[index])) return;
    setOwnPath(next);
    onPathChange?.([...next]);
  };

  const goBack = () => {
    changePath(path.slice(0, -1));
    changeQuery('');
    // The chip goes with the last step.
    input.current?.focus({ preventScroll: true });
  };

  // A closing palette keeps what it showed: what a command changes does not
  // fold inside the fade.
  const now: View = {
    commands: step?.commands ?? commands,
    query: query.trim(),
    loading,
    step,
    depth: step ? path.length : 0,
  };
  const [kept, setKept] = useState({ ...now, canGoBack });
  if (
    open &&
    (kept.commands !== now.commands ||
      kept.query !== now.query ||
      kept.loading !== now.loading ||
      kept.step !== now.step ||
      kept.depth !== now.depth ||
      kept.canGoBack !== canGoBack)
  ) {
    setKept({ ...now, canGoBack });
  }
  const view = open ? now : kept;
  const chipShown = open ? canGoBack : kept.canGoBack;
  // What the chip said, while it folds away.
  const [chip, setChip] = useState(view.step?.label);
  if (chipShown && view.step && chip !== view.step.label) setChip(view.step.label);
  const hint = view.step?.placeholder ?? placeholder;
  const name = view.step ? `${view.step.label}, ${hint}` : placeholder;

  const { contains } = Autocomplete.useFilter();
  const search = view.step?.filter === undefined ? filter : view.step.filter;
  const matches = (option: SelectOption) => {
    const command = option as CommandPaletteCommand;
    if (view.query === '' || search === null) return true;
    if (search) return search(command, view.query);
    const { label, identifier = '', keywords = [] } = command;
    return [label, identifier, ...keywords].some((text) => contains(text, view.query));
  };
  const found = toCommandSections(view.commands)
    .map((section) => ({ ...section, options: section.options.filter(matches) }))
    .filter((section) => section.options.length > 0);

  // With nothing new to show yet, the last results of this step stay while it loads.
  const last = useRef<{ step: string | undefined; sections: Section[] }>({
    step: undefined,
    sections: [],
  });
  const sections =
    view.loading && found.length === 0 && last.current.step === view.step?.value
      ? last.current.sections
      : found;
  useLayoutEffect(() => {
    last.current = { step: view.step?.value, sections: open ? sections : [] };
  });

  const values = sections.flatMap((section) => section.options.map((option) => option.value));
  const signature = JSON.stringify(values);
  // The same list between renders: Base UI takes another one for new results.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => values, [signature]);

  // Base UI keeps the highlight at the same place in the list, which in another
  // step is some other command. Its own Home key takes it back to the first.
  const stepKey = view.step?.value ?? '';
  const headingClassName = cn(
    heading,
    groupLabelVariant === 'title' && 'text-body-sm-semibold text-text',
    // The line is there from the start and only takes a colour, so nothing moves
    // as the first group is filtered out.
    dividers && [
      'border-t border-transparent pt-3 motion-state',
      '[[role=group]~[role=group]_&]:border-line',
    ],
    groupLabelClassName,
  );
  const highlightedStep = useRef(stepKey);
  useLayoutEffect(() => {
    if (highlightedStep.current === stepKey) return;
    highlightedStep.current = stepKey;
    // A step with nothing to show yet highlights the first that arrives.
    if (!open || values.length === 0) return;
    input.current?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  });

  const run = (command: CommandPaletteCommand, event: MouseEvent) => {
    if (command.unavailable) return;
    command.onSelect?.();
    onSelect?.(command);
    if (command.step !== undefined) {
      changePath([...path, command.step]);
      changeQuery('');
    } else if (command.closeOnSelect !== false) {
      changeOpen(false, createChangeEventDetails('item-press', event));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const base = event as KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };
    // Safari ends a composition before its last key, which says only 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Backspace' && event.currentTarget.value === '' && canGoBack) {
      // Held down to clear the text, it does not go on to leave the step.
      event.preventDefault();
      if (!event.repeat) goBack();
      return;
    }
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
        // Escape leaves a step before it closes the palette.
        if (!next && details.reason === 'escape-key' && canGoBack) {
          details.cancel();
          goBack();
          return;
        }
        if (next) opener.current = details.trigger ?? null;
        // The second click of a double-click on the trigger lands outside.
        else if (details.reason === 'outside-press' && (details.event as MouseEvent).detail > 1) {
          details.cancel();
          return;
        }
        changeOpen(next, details);
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          changeQuery(defaultQuery);
          changePath(defaultPath);
        }
        onOpenChangeComplete?.(next);
      }}
    >
      {trigger ? <BaseDialog.Trigger render={trigger} /> : null}
      <DialogSurface
        aria-label={label}
        {...popupProps}
        ref={popupRef}
        opener={opener}
        container={container}
        sheet={sheet}
        initialFocus={initialFocus ?? input}
        finalFocus={finalFocus}
        onFocus={(event) => {
          onFocus?.(event);
          // A press on the footer, a heading or the scrollbar of the list gives
          // focus to what is around it: the keys stay with the field.
          if (!event.target.closest('input, button')) input.current?.focus({ preventScroll: true });
        }}
        className={cn(
          'w-110 overflow-clip rounded-xl p-0 shadow-soft-6',
          // Near the top, so the search field stays put while the height changes.
          '[--palette-top:clamp(0px,8.75dvh_-_1rem,5rem)] mt-(--palette-top) self-start',
          'max-h-[max(15rem,min(35rem,100dvh_-_2rem_-_var(--palette-top)))]',
          // As a sheet it keeps one height, so that the field stays put here too.
          sheet && [
            'max-sm:mt-0 max-sm:self-end max-sm:overflow-clip',
            'max-sm:h-[min(35rem,var(--sheet-room))] max-sm:max-h-none',
          ],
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
                'relative flex h-12 items-center gap-3 rounded-control bg-row ps-4.5 pe-2.5',
                '[--field-loading-edge:0px]',
                // The fill that bounds it is dropped there, and the caret is all
                // the focus it shows otherwise.
                'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
                'forced-colors:has-[input:focus-visible]:outline-2 forced-colors:has-[input:focus-visible]:outline-[Highlight]',
              )}
            >
              <Search aria-hidden className="size-4.5 shrink-0 text-text-muted" />
              <Presence present={chipShown}>
                <span className="shrink-0 motion-item [--collapse-bleed:-8px] [--collapse-gap:--spacing(3)]">
                  <span className="flex">
                    <button
                      type="button"
                      data-command-step=""
                      aria-label={backLabel(chip ?? '')}
                      onClick={goBack}
                      className={cn(
                        'relative inline-flex h-7 max-w-40 cursor-pointer items-center gap-1 rounded-control bg-key ps-2.5 pe-2 touch-target',
                        'text-label-xs text-text-muted outline-hidden motion-state',
                        'hover:text-text focus-visible:shadow-focus-accent',
                        'forced-colors:border forced-colors:border-[CanvasText]',
                      )}
                    >
                      <span className="min-w-0 overflow-hidden whitespace-nowrap">
                        <Crossfade resize="both" swapKey={chip ?? ''}>
                          {chip}
                        </Crossfade>
                      </span>
                      <X aria-hidden className="size-3.5 shrink-0" />
                    </button>
                  </span>
                </span>
              </Presence>
              <Autocomplete.Input
                ref={input}
                aria-label={name}
                aria-busy={loading || undefined}
                placeholder={hint}
                enterKeyHint="go"
                onKeyDown={handleKeyDown}
                className="h-full w-0 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-ellipsis text-text outline-none field-text-motion"
              />
              <BaseDialog.Close
                aria-label={touch ? closeLabel : `${closeLabel}, ${escapeKeyLabel}`}
                className={cn(
                  'relative inline-flex h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-control bg-key touch-target',
                  touch ? 'px-1.5' : 'px-2.5',
                  'text-label-xs text-text-muted outline-hidden motion-state',
                  'hover:text-text focus-visible:shadow-focus-accent',
                  'forced-colors:border forced-colors:border-[CanvasText]',
                )}
              >
                <Crossfade swapKey={touch ? 'mark' : 'key'}>
                  {touch ? <X aria-hidden className="size-4" /> : <bdi>{escapeKeyLabel}</bdi>}
                </Crossfade>
              </BaseDialog.Close>
              <LoadingLine loading={loading} label={loadingLabel} />
            </div>
          </div>
          <Results
            view={view}
            sections={sections}
            headingClassName={headingClassName}
            highlighted={highlighted}
            run={run}
            open={open}
            viewport={viewport}
            label={label}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            loadingMessage={loadingMessage}
            resultsMessage={resultsMessage}
            highlight={highlightMatches}
          />
        </Autocomplete.Root>
        {/* Keys for those who can see them; screen readers know a combobox. A
            touch screen has none to press. */}
        <Presence present={!touch}>
          <div
            aria-hidden
            data-command-footer=""
            className={cn(
              'flex min-h-12 shrink-0 flex-wrap content-center items-center gap-x-4 gap-y-1 px-5 py-2 text-body-xs text-text-muted motion-fade',
              sheet && 'max-sm:mt-auto',
            )}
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
                <bdi>{escapeKeyLabel}</bdi>
              </kbd>
              <Crossfade swapKey={chipShown ? 'back' : 'close'}>
                {chipShown ? backHint : closeHint}
              </Crossfade>
            </span>
          </div>
        </Presence>
      </DialogSurface>
    </BaseDialog.Root>
  );
}
