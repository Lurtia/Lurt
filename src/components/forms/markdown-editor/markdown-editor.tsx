'use client';

import { Field } from '@base-ui/react/field';
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { useScrollTabStop } from '../../overlays/drawer/use-scroll-tab-stop';
import { pastedFiles } from '../../data/chat-composer/files';
import { Tab, Tabs, TabsList, TabsPanel } from '../../navigation/tabs';
import { ActionsRow } from '../editor/actions-row';
import { icons, menuCommands, type BlockFormat, type MenuCommand } from '../editor/commands';
import { defaultEditorLabels, type EditorLabels } from '../editor/labels';
import { fileMarkdown, mentionMarkdown } from '../editor/markdown-syntax';
import {
  SelectionToolbar,
  selectionRect,
  useSelectionToolbar,
  type TextRange,
} from '../editor/selection-toolbar';
import { SuggestionMenu, suggestionId } from '../editor/suggestion-menu';
import { EditorToolbar, type ToolbarItem } from '../editor/toolbar';
import { triggerAt, type Trigger } from '../editor/triggers';
import type {
  EditorActions,
  EditorCommand,
  EditorMention,
  EditorTrigger,
  EditorUpload,
} from '../editor/types';
import { useSuggestions } from '../editor/use-suggestions';
import { UploadList, useUploads } from '../editor/use-uploads';
import { AutoHeight } from '../field/auto-height';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { useControlPress } from '../field/use-control-press';
import { caretRect } from './caret';
import {
  applyEdit,
  continueList,
  formatBlock,
  indentLines,
  insertLink,
  insertParagraph,
  insertText,
  linkOnPaste,
  mapOffset,
  replaceQuery,
  toggleWrap,
  type Edit,
  type Selection,
} from './editing';

export type MarkdownEditorMode = 'write' | 'preview';

/** What the editor can be told to do from outside, through `actionsRef`. */
export type MarkdownEditorActions = EditorActions;

/**
 * Besides these, takes every prop of a `<textarea>` but `rows` and `cols`, and
 * they go on the textarea. Without a `label`, give it an `aria-label` or
 * `aria-labelledby`.
 */
export interface MarkdownEditorProps
  extends
    Omit<
      ComponentProps<'textarea'>,
      'children' | 'className' | 'style' | 'value' | 'defaultValue' | 'rows' | 'cols' | 'onSubmit'
    >,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** Goes on the outermost element. */
  className?: string;
  /** Goes on the outermost element. */
  style?: ComponentProps<'div'>['style'];
  /** The Markdown. */
  value?: string;
  /** The text at first, and after a form reset. @default '' */
  defaultValue?: string;
  /** Called with the new text as it changes. */
  onValueChange?: (value: string) => void;
  /** Called on Cmd+Enter or Ctrl+Enter with the text. */
  onSubmit?: (value: string) => void;
  /** Who `@` offers. */
  mentions?: readonly EditorMention[];
  /**
   * Called with what is typed after `@`, and with `null` when the list closes,
   * to search for mentions elsewhere.
   */
  onMentionQueryChange?: (query: string | null) => void;
  /**
   * Whether `mentions` are matched against what is typed. Turn it off when they
   * are already the results of a search.
   * @default true
   */
  filterMentions?: boolean;
  /** Shows that mentions are still on their way. @default false */
  mentionsLoading?: boolean;
  /**
   * Your own commands of the `/` menu, after the built-in ones. `false` turns
   * the menu off, and `/` is then plain text.
   */
  commands?: readonly EditorCommand[] | false;
  /**
   * Lists of your own that a character opens, such as `#` for issues or `:` for
   * emoji.
   */
  triggers?: readonly EditorTrigger[];
  /**
   * Buttons of your own inside the field, such as Attach and Send: a row under
   * the text, aligned to the end, where `me-auto` on one pushes the rest away.
   * They are yours to disable, and they stay while previewing.
   */
  actions?: ReactNode;
  /** To act on the editor from outside, such as with an attach button of your own. */
  actionsRef?: Ref<MarkdownEditorActions>;
  /**
   * Sends a file. With it files can be picked, pasted and dropped; without it
   * the editor takes none. A file that arrives while the editor is disabled or
   * read only goes in once it can be changed again.
   */
  onUpload?: EditorUpload;
  /** Which files are taken, as on `<input type="file">`. */
  accept?: string;
  /** Called as the first upload starts and as the last one ends. */
  onUploadingChange?: (uploading: boolean) => void;
  /**
   * Draws the text for the Preview tab, such as with `Markdown` from
   * `@lurtia/lurt/markdown`. Without it there are no tabs.
   */
  renderPreview?: (value: string) => ReactNode;
  /** Which tab is open. */
  mode?: MarkdownEditorMode;
  /** @default 'write' */
  defaultMode?: MarkdownEditorMode;
  onModeChange?: (mode: MarkdownEditorMode) => void;
  /**
   * The formatting buttons: `true` keeps them in a row above the text,
   * `'selection'` shows them beside selected text only, where Alt+F10 goes to
   * them and Escape comes back. Those to mention and to attach are then left
   * out: `@`, `/`, pasting and dropping do both, or add buttons of your own with
   * `actions`. The keys and `/` work without any.
   * @default true
   */
  toolbar?: boolean | 'selection';
  /** The height of the empty editor, in lines. @default 4 */
  minRows?: number;
  /** How many lines it grows to before it scrolls. @default 16 */
  maxRows?: number;
  /** The built-in words, for translation. */
  labels?: Partial<EditorLabels>;
}

const noMentions: readonly EditorMention[] = [];
const noCommands: readonly EditorCommand[] = [];

/** The lines of `text-body-md` and the 10px above and below the text. */
const linesHigh = (rows: number) => `${rows * 1.25 + 1.25}rem`;

/** Text set the way the textarea sets it, so that it wraps in the same places. */
const textLook =
  'px-[calc(--spacing(4)-1px)] py-2.5 text-body-md whitespace-pre-wrap wrap-break-word';

const wrappers: Record<string, string> = { b: '**', i: '_', e: '`' };

/**
 * Makes the edit as typing would, so that Cmd+Z takes it back. The field takes
 * the focus.
 */
function type(element: HTMLTextAreaElement, edit: Edit) {
  const expected = applyEdit(element.value, edit);
  element.focus();
  element.setSelectionRange(edit.start, edit.end);
  // It fires `input`, which reaches `onChange` like a key press.
  const done =
    typeof document.execCommand === 'function' &&
    (edit.insert
      ? document.execCommand('insertText', false, edit.insert)
      : edit.start === edit.end || document.execCommand('delete'));
  if (!done || element.value !== expected) {
    // No `execCommand`, or it refused: this step is not on the undo stack.
    element.setRangeText(edit.insert, edit.start, edit.end);
    if (element.value !== expected) element.value = expected;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }
  element.setSelectionRange(edit.selection.start, edit.selection.end);
}

const selectionOf = (element: HTMLTextAreaElement): Selection => ({
  start: element.selectionStart,
  end: element.selectionEnd,
});

/** What the preview shows, which scrolls when it is taller than the editor may grow. */
function Preview({
  empty,
  label,
  style,
  children,
}: {
  empty: boolean;
  label: string;
  style: ComponentProps<'div'>['style'];
  children: ReactNode;
}) {
  const scroll = useScrollTabStop();
  return (
    <div
      ref={scroll}
      data-editor-preview=""
      role="group"
      aria-label={label}
      style={style}
      className={cn(
        'overflow-y-auto rounded-snug px-[calc(--spacing(4)-1px)] py-2.5 text-body-md outline-hidden motion-state',
        'focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-shadow-focus-accent)]',
        empty && 'text-text-muted',
      )}
    >
      {children}
    </div>
  );
}

/**
 * A Markdown editor: a textarea with a formatting toolbar, `/` commands, `@`
 * mentions, lists of your own, uploads and a preview. The value is the Markdown as typed. Cmd+B,
 * Cmd+I and Cmd+E format, Cmd+K links a selection, Cmd+] and Cmd+[ indent, and
 * Enter continues a list.
 */
export function MarkdownEditor({
  className,
  style,
  label,
  helper,
  error,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onSubmit,
  mentions = noMentions,
  onMentionQueryChange,
  filterMentions = true,
  mentionsLoading = false,
  commands: commandsProp = noCommands,
  triggers,
  actions,
  actionsRef,
  onUpload,
  accept,
  onUploadingChange,
  renderPreview,
  mode: modeProp,
  defaultMode = 'write',
  onModeChange,
  toolbar = true,
  minRows = 4,
  maxRows = 16,
  labels: labelsProp,
  id,
  name,
  disabled = false,
  readOnly = false,
  ref,
  onChange,
  onKeyDown,
  onPaste,
  onSelect,
  onFocus,
  onBlur,
  onCompositionStart,
  onCompositionEnd,
  onScroll,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: MarkdownEditorProps) {
  const labels = useMemo(() => ({ ...defaultEditorLabels, ...labelsProp }), [labelsProp]);
  const ownId = useId();
  const textId = id ?? `${ownId}text`;
  const textarea = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => textarea.current!, []);

  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp ?? ownValue;
  const [ownMode, setOwnMode] = useState(defaultMode);
  const mode = renderPreview ? (modeProp ?? ownMode) : 'write';
  const writing = mode === 'write';
  const editable = !disabled && !readOnly;

  const commit = (next: string) => {
    setOwnValue(next);
    onValueChange?.(next);
  };

  // What is being typed that opens a list, found in the text and the caret.
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const composing = useRef(false);
  const kinds = {
    mention: mentions.length > 0 || Boolean(onMentionQueryChange),
    command: commandsProp !== false,
    custom: triggers,
  };
  /**
   * `typed`: the text changed at the caret. A caret that only moves closes or
   * narrows a list but opens none: the Enter after "see /table" is a new line.
   */
  const refresh = (element: HTMLTextAreaElement, typed: boolean) => {
    const { start, end } = selectionOf(element);
    const found =
      start === end && !element.readOnly && !composing.current
        ? triggerAt(element.value, start, kinds)
        : null;
    setTrigger((before) => {
      const same =
        found &&
        before?.kind === found.kind &&
        before.start === found.start &&
        before.character === found.character;
      if (!found || (!typed && !same)) return null;
      return same && before.query === found.query ? before : found;
    });
  };

  // What the field held when it was last seen, to keep the caret with its text
  // when the value is replaced from outside.
  const seen = useRef({ text: value, start: value.length, end: value.length });
  // The same as state, for the toolbar that stands by the selection.
  const [range, setRange] = useState<TextRange | null>(null);
  const remember = (element: HTMLTextAreaElement) => {
    const { start, end } = selectionOf(element);
    seen.current = { text: element.value, start, end };
    setRange((before) =>
      before?.from === start && before.to === end ? before : { from: start, to: end },
    );
  };
  useLayoutEffect(() => {
    const element = textarea.current;
    const before = seen.current;
    if (!element || value === before.text) return;
    if (hasFocus(element)) {
      const start = mapOffset(before.text, value, before.start);
      element.setSelectionRange(start, Math.max(start, mapOffset(before.text, value, before.end)));
    }
    remember(element);
    setTrigger(null);
  }, [value]);

  // React tells of no selection that a click inside it collapses.
  useEffect(() => {
    if (toolbar !== 'selection') return;
    const changed = () => {
      const element = textarea.current;
      if (element && hasFocus(element)) remember(element);
    };
    document.addEventListener('selectionchange', changed);
    return () => document.removeEventListener('selectionchange', changed);
  }, [toolbar]);

  const apply = (edit: Edit) => {
    const element = textarea.current!;
    type(element, edit);
    remember(element);
    refresh(element, true);
  };
  /** An edit of the selection as it is now, from a button or a key. */
  const format = (edit: (text: string, selection: Selection) => Edit | null) => {
    const element = textarea.current!;
    if (!editable) return;
    const made = edit(element.value, selectionOf(element));
    if (made) apply(made);
  };

  const visited = useRef(false);
  const uploads = useUploads({
    editable,
    onUpload,
    accept,
    onUploadingChange,
    onUploaded: (result, file) => {
      const element = textarea.current;
      if (!element) return;
      // A field nobody has been in has its caret at the start, a place nobody
      // chose: a file added to it goes after the text.
      const at = visited.current ? element.selectionEnd : element.value.length;
      const edit = insertParagraph(element.value, at, fileMarkdown(result, file));
      // Someone typing on keeps their place; elsewhere the focus is left alone.
      if (hasFocus(element)) {
        const { start, end } = selectionOf(element);
        const moved = (at: number) => (at < edit.start ? at : at + edit.insert.length);
        type(element, { ...edit, selection: { start: moved(start), end: moved(end) } });
        remember(element);
      } else {
        // Into the field at once: the next file may arrive before a render.
        element.setRangeText(edit.insert, edit.start, edit.end, 'end');
        element.dispatchEvent(new Event('input', { bubbles: true }));
        // Nobody is typing, so an `@` or `/` before the file opens nothing.
        setTrigger(null);
      }
    },
  });

  const picker = useRef<HTMLInputElement>(null);
  const { add: addFiles } = uploads;
  const takesFiles = Boolean(onUpload) && editable;
  useImperativeHandle(
    actionsRef,
    () => ({
      openFilePicker: () => {
        if (takesFiles) picker.current?.click();
      },
      addFiles: (files) => {
        if (takesFiles) addFiles(Array.from(files));
      },
    }),
    [takesFiles, addFiles],
  );

  /** Types a character that opens a list, apart from the word before it. */
  const openList = (character: '@' | '/') => {
    format((text, selection) => {
      const before = text[selection.start - 1];
      const space = before && !/\s/.test(before) ? ' ' : '';
      return insertText(selection, `${space}${character}`);
    });
  };

  const commands = useMemo(
    () =>
      commandsProp === false
        ? []
        : menuCommands(labels, commandsProp, {
            mention: mentions.length > 0 || Boolean(onMentionQueryChange),
            attach: Boolean(onUpload),
          }),
    [commandsProp, labels, mentions.length, onMentionQueryChange, onUpload],
  );

  const pickCommand = (command: MenuCommand, { start }: Trigger) => {
    const element = textarea.current!;
    const end = element.selectionStart;
    const { format: kind, insert } = command;
    setTrigger(null);
    apply(
      replaceQuery(element.value, start, end, (without, at) => {
        if (kind === 'mention') return insertText(at, '@');
        if (kind === 'attach') return insertText(at, '');
        if (kind) return formatBlock(without, at, kind);
        return insertText(at, insert ?? '');
      }),
    );
    if (kind === 'attach') picker.current?.click();
    command.onSelect?.();
  };

  const suggestions = useSuggestions({
    trigger: writing && editable ? trigger : null,
    mentions,
    filterMentions,
    onMentionQueryChange,
    mentionsLoading,
    commands,
    triggers,
    labels,
    onPickSuggestion: ({ insert }, { start }) => {
      const element = textarea.current!;
      const end = element.selectionStart;
      const space = /\s$/.test(insert) || /^\s/.test(element.value.slice(end)) ? '' : ' ';
      apply(insertText({ start, end }, `${insert}${space}`));
      // After the edit: what was put in may read as the character asking again.
      setTrigger(null);
    },
    onPickMention: (mention, { start }) => {
      const element = textarea.current!;
      const end = element.selectionStart;
      const space = /^\s/.test(element.value.slice(end)) ? '' : ' ';
      setTrigger(null);
      apply(insertText({ start, end }, `${mentionMarkdown(mention)}${space}`));
    },
    onPickCommand: pickCommand,
  });
  const { menu } = suggestions;

  // Where the list stands: by its character, so it does not slide as one types.
  const [at, setAt] = useState({ start: 0, scrolled: 0 });
  if (menu.open && trigger && at.start !== trigger.start) setAt({ ...at, start: trigger.start });
  const rect = useCallback(
    () => caretRect(textarea.current!, at.start),
    // `scrolled` gives the list a new function, which moves it.
    [at.start, at.scrolled],
  );

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange?.(event);
    const element = event.currentTarget;
    remember(element);
    commit(element.value);
    refresh(element, true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    // 229: the key belongs to an input method, as Safari reports its Enter.
    if (event.defaultPrevented || composing.current || event.nativeEvent.isComposing) return;
    if (event.keyCode === 229 || suggestions.onKeyDown(event)) return;
    const element = event.currentTarget;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();

    if (command && key === 'enter' && onSubmit) {
      event.preventDefault();
      onSubmit(element.value);
      return;
    }
    if (!editable) return;
    const run = (edit: (text: string, selection: Selection) => Edit | null) => {
      event.preventDefault();
      format(edit);
    };
    if (command && !event.altKey) {
      // By the place of the key too, as Shift and layouts change what it types.
      if (event.shiftKey) {
        if (key === 'x') run((text, selection) => toggleWrap(text, selection, '~~'));
      } else if (Object.hasOwn(wrappers, key)) {
        run((text, selection) => toggleWrap(text, selection, wrappers[key]!));
      } else if (key === 'k' && element.selectionStart !== element.selectionEnd) {
        // Without a selection Cmd+K is left to the page, such as a command palette.
        event.stopPropagation();
        run(insertLink);
      } else if (event.code === 'BracketRight' || event.code === 'BracketLeft') {
        const direction = event.code === 'BracketRight' ? 1 : -1;
        run((text, selection) => indentLines(text, selection, direction));
      }
    } else if (key === 'enter' && !command && !event.shiftKey && !event.altKey) {
      const edit = continueList(element.value, selectionOf(element));
      if (edit) run(() => edit);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || !editable) return;
    const files = takesFiles ? pastedFiles(event.clipboardData) : [];
    if (files.length > 0) {
      event.preventDefault();
      uploads.add(files);
      return;
    }
    const pasted = event.clipboardData.getData('text/plain');
    const element = event.currentTarget;
    const edit = linkOnPaste(element.value, selectionOf(element), pasted);
    if (!edit) return;
    event.preventDefault();
    apply(edit);
  };

  const [dragging, setDragging] = useState(false);
  const handleDrag = (event: DragEvent<HTMLDivElement>) => {
    if (!onUpload || !event.dataTransfer.types.includes('Files')) return false;
    // Also while nothing can be added, or the browser would open the file.
    event.preventDefault();
    if (takesFiles) return true;
    event.dataTransfer.dropEffect = 'none';
    return false;
  };

  const listen = useCallback(
    (element: HTMLTextAreaElement | null) => {
      textarea.current = element;
      const form = element?.form;
      if (!form) return;
      const reset = (event: Event) => {
        if (!event.defaultPrevented) setOwnValue(defaultValue);
      };
      // After the handlers of the page, which may call preventDefault.
      const later = (event: Event) => queueMicrotask(() => reset(event));
      form.addEventListener('reset', later);
      return () => {
        textarea.current = null;
        form.removeEventListener('reset', later);
      };
    },
    [defaultValue],
  );

  const press = useControlPress('textarea');
  const floating = useSelectionToolbar({
    enabled: toolbar === 'selection' && editable && writing,
    range,
    focusText: () => textarea.current?.focus(),
  });
  const { from: selectedFrom, to: selectedTo } = floating.range;
  const selectionBox = useCallback(
    () => {
      const field = textarea.current;
      if (!field) return new DOMRect();
      return selectionRect(
        caretRect(field, selectedFrom),
        caretRect(field, Math.max(selectedFrom, selectedTo - 1)),
        field.getBoundingClientRect(),
      );
    },
    // The text and its scroll move the selection; a new function moves the toolbar.
    [selectedFrom, selectedTo, value, floating.scrolled],
  );

  const block = (kind: BlockFormat): ToolbarItem => ({
    key: kind,
    label: kind === 'heading2' ? labels.heading : labels[kind],
    icon: icons[kind],
    onPress: () => format((text, selection) => formatBlock(text, selection, kind)),
  });
  const wrap = (
    key: 'bold' | 'italic' | 'strikethrough' | 'code',
    marker: string,
    shortcut: string,
  ): ToolbarItem => ({
    key,
    label: labels[key],
    icon: icons[key],
    shortcut,
    onPress: () => format((text, selection) => toggleWrap(text, selection, marker)),
  });
  const groups: ToolbarItem[][] = [
    [
      block('heading2'),
      wrap('bold', '**', 'Control+B Meta+B'),
      wrap('italic', '_', 'Control+I Meta+I'),
      wrap('strikethrough', '~~', 'Control+Shift+X Meta+Shift+X'),
    ],
    [
      {
        key: 'link',
        label: labels.link,
        icon: icons.link,
        onPress: () => format(insertLink),
      },
      wrap('code', '`', 'Control+E Meta+E'),
      block('codeBlock'),
    ],
    [block('quote'), block('bullet'), block('numbered'), block('task')],
    [
      ...(kinds.mention
        ? [
            {
              key: 'mention',
              label: labels.mention,
              icon: icons.mention,
              onPress: () => openList('@'),
            },
          ]
        : []),
      ...(onUpload
        ? [
            {
              key: 'attach',
              label: labels.attach,
              icon: icons.attach,
              onPress: () => picker.current?.click(),
            },
          ]
        : []),
    ],
  ];

  const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';

  const write = (
    <div
      {...floating.text}
      className="min-w-0 cursor-text"
      onMouseDown={press.onMouseDown}
      onClick={press.onClick}
    >
      {toolbar === true ? (
        <EditorToolbar
          label={labels.toolbar}
          groups={groups}
          disabled={!editable}
          controls={textId}
          className="cursor-default px-1.5 pt-1.5"
        />
      ) : null}
      {/* Clipped, not hidden: a hidden box would scroll to the caret as it grows. */}
      <AutoHeight className="overflow-clip!">
        <div className="relative grid grid-cols-[minmax(0,1fr)]">
          {/* As high as the text, which is what the textarea then is. */}
          <div
            aria-hidden
            data-sizer=""
            className={cn(textLook, 'invisible col-start-1 row-start-1 overflow-hidden')}
            style={{ minHeight: linesHigh(minRows), maxHeight: linesHigh(maxRows) }}
          >
            {`${value}\u200b`}
          </div>
          <Field.Control
            id={textId}
            name={name}
            disabled={disabled}
            value={value}
            aria-describedby={describedBy}
            aria-invalid={ariaInvalid}
            render={
              <textarea
                {...props}
                ref={listen}
                rows={1}
                readOnly={readOnly}
                data-editor-text=""
                // A textbox still, which names its list only while it has one.
                aria-keyshortcuts={toolbar === 'selection' ? 'Alt+F10' : undefined}
                aria-autocomplete={menu.open ? 'list' : undefined}
                aria-controls={menu.open ? menu.id : undefined}
                aria-activedescendant={
                  menu.open && menu.activeKey !== undefined
                    ? suggestionId(menu.id, menu.activeKey)
                    : undefined
                }
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onSelect={(event) => {
                  onSelect?.(event);
                  remember(event.currentTarget);
                  refresh(event.currentTarget, false);
                }}
                onFocus={(event) => {
                  onFocus?.(event);
                  visited.current = true;
                }}
                onBlur={(event) => {
                  onBlur?.(event);
                  setTrigger(null);
                }}
                onScroll={(event) => {
                  onScroll?.(event);
                  if (menu.open) setAt((now) => ({ ...now, scrolled: now.scrolled + 1 }));
                }}
                onCompositionStart={(event) => {
                  onCompositionStart?.(event);
                  composing.current = true;
                  setTrigger(null);
                }}
                onCompositionEnd={(event) => {
                  onCompositionEnd?.(event);
                  composing.current = false;
                  refresh(event.currentTarget, true);
                }}
              />
            }
            className={cn(
              textLook,
              // outline-none, not outline-hidden: the card shows focus.
              'col-start-1 row-start-1 block h-full w-full resize-none overflow-y-auto bg-transparent',
              'text-text outline-none field-text-motion [scrollbar-width:thin]',
              'disabled:cursor-not-allowed disabled:text-disabled-text',
              'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
            )}
          />
        </div>
      </AutoHeight>
    </div>
  );

  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {label ? (
        <Field.Label
          aria-disabled={disabled || undefined}
          className={cn(
            fieldLabel,
            'group-has-[textarea:disabled]/field:text-disabled-text',
            'forced-colors:group-has-[textarea:disabled]/field:text-[GrayText]',
          )}
        >
          {label}
        </Field.Label>
      ) : null}
      <div
        data-markdown-editor=""
        data-dragging={dragging ? '' : undefined}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        style={style}
        className={cn(
          'field-border relative flex w-full min-w-0 flex-col rounded-xl motion-state',
          'data-dragging:border-accent data-dragging:bg-accent-soft',
          'forced-colors:data-dragging:outline-solid forced-colors:data-dragging:outline-[Highlight]',
        )}
        onDragEnter={(event) => {
          if (handleDrag(event)) setDragging(true);
        }}
        onDragOver={(event) => {
          if (handleDrag(event)) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          setDragging(false);
          if (!handleDrag(event)) return;
          uploads.add(Array.from(event.dataTransfer.files));
        }}
      >
        {renderPreview ? (
          <Tabs
            variant="pill"
            value={mode}
            onValueChange={(next: MarkdownEditorMode) => {
              setOwnMode(next);
              setTrigger(null);
              onModeChange?.(next);
            }}
            className="w-full justify-items-stretch gap-y-0"
          >
            <TabsList aria-label={labels.mode} className="ms-1.5 mt-1.5 bg-row">
              <Tab value="write" className="h-7 px-3 text-label-sm">
                {labels.write}
              </Tab>
              <Tab value="preview" className="h-7 px-3 text-label-sm">
                {labels.preview}
              </Tab>
            </TabsList>
            {/* Kept while previewing, so its undo history survives the switch. */}
            <TabsPanel value="write" keepMounted>
              {write}
            </TabsPanel>
            <TabsPanel value="preview" className="p-1">
              <Preview
                empty={!value.trim()}
                label={labels.preview}
                style={{
                  // As high as what it takes the place of, so the switch is calm.
                  minHeight: `calc(${linesHigh(minRows)} + ${toolbar === true ? '2.375rem' : '0rem'} - 0.5rem)`,
                  maxHeight: `calc(${linesHigh(maxRows)} + ${toolbar === true ? '2.375rem' : '0rem'})`,
                }}
              >
                {value.trim() ? renderPreview(value) : labels.emptyPreview}
              </Preview>
            </TabsPanel>
          </Tabs>
        ) : (
          write
        )}
        {onUpload ? (
          <div className="px-2 pb-2 transition-[padding] duration-(--lurt-duration-base) ease-(--lurt-ease-standard) has-data-empty:pb-0 motion-reduce:transition-none">
            <UploadList
              uploads={uploads.uploads}
              remove={uploads.remove}
              retry={uploads.retry}
              labels={labels}
              disabled={disabled}
              finalFocus={textarea}
            />
          </div>
        ) : null}
        <ActionsRow>{actions}</ActionsRow>
        {onUpload ? (
          <input
            ref={picker}
            type="file"
            hidden
            multiple
            accept={accept}
            tabIndex={-1}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              // The same file can be chosen again.
              event.currentTarget.value = '';
              const element = textarea.current!;
              if (!visited.current) {
                element.setSelectionRange(element.value.length, element.value.length);
              }
              // Before the upload, which may end at once and needs the caret.
              element.focus();
              uploads.add(files);
            }}
          />
        ) : null}
      </div>
      <SuggestionMenu {...menu} rect={rect} context={textarea} />
      {toolbar === 'selection' ? (
        <SelectionToolbar
          toolbar={floating}
          rect={selectionBox}
          context={textarea}
          label={labels.toolbar}
          // Without those that put something in: it would replace the selection.
          groups={groups.slice(0, -1)}
          controls={textId}
        />
      ) : null}
      <span role="status" className="sr-only">
        {suggestions.announcement}
      </span>
    </FieldFrame>
  );
}
