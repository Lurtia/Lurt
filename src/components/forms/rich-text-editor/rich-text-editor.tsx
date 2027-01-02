'use client';

import { Field } from '@base-ui/react/field';
import type { Editor } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { pastedFiles } from '../../data/chat-composer/files';
import { ActionsRow } from '../editor/actions-row';
import { icons, menuCommands, type BlockFormat, type MenuCommand } from '../editor/commands';
import { defaultEditorLabels, type EditorLabels } from '../editor/labels';
import { uploadedFile } from '../editor/markdown-syntax';
import { SelectionToolbar, selectionRect, useSelectionToolbar } from '../editor/selection-toolbar';
import { SuggestionMenu, suggestionId } from '../editor/suggestion-menu';
import { EditorToolbar, type ToolbarItem } from '../editor/toolbar';
import { triggerAt, type Trigger } from '../editor/triggers';
import type { EditorActions, EditorCommand, EditorMention, EditorUpload } from '../editor/types';
import { useSuggestions } from '../editor/use-suggestions';
import { UploadList, useUploads } from '../editor/use-uploads';
import { AutoHeight } from '../field/auto-height';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { editorExtensions } from './extensions';
import { LinkPopover } from './link-popover';

/** What the editor can be told to do from outside, through `actionsRef`. */
export type RichTextEditorActions = EditorActions;

/**
 * Besides these, takes every prop of a `<div>`, and they go on the outermost
 * element. Without a `label`, give it an `aria-label` or `aria-labelledby`,
 * which name the text. Those two, `aria-describedby`, `aria-invalid` and
 * `aria-required` go on the text itself.
 */
export interface RichTextEditorProps
  extends
    Omit<ComponentProps<'div'>, 'children' | 'defaultValue' | 'onSubmit' | 'ref'>,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** The document, as Markdown. */
  value?: string;
  /** The text at first, and after a form reset. @default '' */
  defaultValue?: string;
  /** Called with the document as Markdown, as it is edited. */
  onValueChange?: (value: string) => void;
  /** Called on Cmd+Enter or Ctrl+Enter with the document. */
  onSubmit?: (value: string) => void;
  /** Submits the Markdown with the form under this name. */
  name?: string;
  /** Shown while the document is empty. */
  placeholder?: string;
  disabled?: boolean;
  /** The text can be read, selected and copied, but not changed. */
  readOnly?: boolean;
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
   * the menu off, and `/` is then plain text. `insert` is read as Markdown.
   */
  commands?: readonly EditorCommand[] | false;
  /**
   * Buttons of your own inside the field, such as Attach and Send: a row under
   * the text, aligned to the end, where `me-auto` on one pushes the rest away.
   * They are yours to disable.
   */
  actions?: ReactNode;
  /** To act on the editor from outside, such as with an attach button of your own. */
  actionsRef?: Ref<RichTextEditorActions>;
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
  /** The element the text is typed in, to focus it. */
  ref?: Ref<HTMLElement>;
}

const noMentions: readonly EditorMention[] = [];
const noCommands: readonly EditorCommand[] = [];

/** The lines of `text-body-md` and the 10px above and below the text. */
const linesHigh = (rows: number) => `${rows * 1.25 + 1.25}rem`;

const textLook = 'px-[calc(--spacing(4)-1px)] py-2.5 text-body-md wrap-break-word';

/** What `/` or `@` the caret is in, read from the block it stands in. */
function findTrigger(
  editor: Editor,
  kinds: { mention: boolean; command: boolean },
): Trigger | null {
  const { selection } = editor.state;
  const { $from } = selection;
  if (!selection.empty || !editor.isEditable || editor.view.composing) return null;
  if ($from.parent.type.spec.code || $from.marks().some((mark) => mark.type.name === 'code')) {
    return null;
  }
  // One character for a mention, an image or a break, as their positions count.
  const text = $from.parent.textBetween(0, $from.parentOffset, undefined, '\uFFFC');
  const found = triggerAt(text, text.length, kinds);
  return found && { ...found, start: $from.start() + found.start };
}

/**
 * Nothing but empty lines. A list, a table or a code block with nothing typed in
 * it is something, which `editor.isEmpty` does not count.
 */
function blank({ state: { doc } }: Editor) {
  for (let index = 0; index < doc.childCount; index++) {
    const node = doc.child(index);
    if (node.type.name !== 'paragraph' || node.childCount > 0) return false;
  }
  return true;
}

/** The document as Markdown, without the empty lines Tiptap keeps at its end. */
const read = (editor: Editor) =>
  blank(editor)
    ? ''
    : editor
        .getMarkdown()
        .replace(/(?:\s|&nbsp;)+$/, '')
        // The space after an empty task is what makes it one.
        .replace(/([-+*] \[[ xX]\])$/, '$1 ');

/**
 * Puts a finished upload in a paragraph, with an empty one after it to type on.
 * `placed` holds the paragraphs uploads have made: a file follows those.
 */
function insertFile(
  editor: Editor,
  file: ReturnType<typeof uploadedFile>,
  focused: boolean,
  placed: WeakSet<object>,
) {
  const { url, name, image } = file;
  const node = image
    ? { type: 'image', attrs: { src: url, alt: name } }
    : { type: 'text', text: name, marks: [{ type: 'link', attrs: { href: url } }] };
  const { $to } = editor.state.selection;
  // A cell of a Markdown table holds a line of text and no paragraphs.
  for (let depth = $to.depth; depth > 0; depth--) {
    if ($to.node(depth).type.name !== 'table') continue;
    editor.commands.insertContentAt($to.pos, node, { updateSelection: true });
    return;
  }
  const empty = $to.parent.type.name === 'paragraph' && $to.parent.content.size === 0;
  // Someone typing in the middle of a text is not taken away from it. The files
  // then go after the paragraph, in the order they came.
  const move = empty || !focused;
  let at = empty ? $to.before() : $to.after();
  if (!move) {
    for (let next = editor.state.doc.nodeAt(at); next && placed.has(next); ) {
      at += next.nodeSize;
      next = editor.state.doc.nodeAt(at);
    }
  }
  editor.commands.insertContentAt(
    empty ? { from: at, to: $to.after() } : at,
    [{ type: 'paragraph', content: [node] }, { type: 'paragraph' }],
    { updateSelection: move },
  );
  const filled = editor.state.doc.nodeAt(at);
  const after = filled && editor.state.doc.nodeAt(at + filled.nodeSize);
  for (const made of [filled, after]) if (made) placed.add(made);
}

/**
 * A what-you-see-is-what-you-get editor whose value is Markdown, with a
 * formatting toolbar, `/` commands, `@` mentions and uploads. Markdown typed
 * into it, such as `## ` or `**bold**`, is formatted as it is typed. Tab
 * indents in a list and moves through a table; after Escape it leaves the
 * editor.
 */
export function RichTextEditor({
  className,
  label,
  helper,
  error,
  value,
  defaultValue = '',
  onValueChange,
  onSubmit,
  name,
  placeholder,
  disabled = false,
  readOnly = false,
  mentions = noMentions,
  onMentionQueryChange,
  filterMentions = true,
  mentionsLoading = false,
  commands: commandsProp = noCommands,
  actions,
  actionsRef,
  onUpload,
  accept,
  onUploadingChange,
  toolbar = true,
  minRows = 4,
  maxRows = 16,
  labels: labelsProp,
  ref,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: RichTextEditorProps) {
  const labels = useMemo(() => ({ ...defaultEditorLabels, ...labelsProp }), [labelsProp]);
  const ownId = useId();
  const textId = id ?? `${ownId}text`;
  const labelId = `${ownId}label`;
  const messageId = `${ownId}message`;
  const editable = !disabled && !readOnly;

  // The Markdown the document was last read from or written as.
  const markdown = useRef(value ?? defaultValue);
  const [current, setCurrent] = useState(value ?? defaultValue);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [linking, setLinking] = useState<{ href: string; from: number; to: number } | null>(null);
  const [placed] = useState(() => new WeakSet<object>());
  const kinds = {
    mention: mentions.length > 0 || Boolean(onMentionQueryChange),
    command: commandsProp !== false,
  };

  // The editor is made once: what it calls is read as it is at the time.
  const live = useRef({
    kinds,
    onValueChange,
    taskItem: labels.taskItem,
    keydown: (_event: KeyboardEvent): boolean => false,
    paste: (_event: ClipboardEvent): boolean => false,
    // The attributes of the element the text is typed in, which Tiptap owns.
    attributes: {} as Record<string, string>,
  });
  const [extensions] = useState(() => editorExtensions(() => live.current.taskItem));
  /** Escape was the last key: the next Tab leaves the editor. */
  const leaving = useRef(false);

  const refresh = (editor: Editor, typed: boolean) => {
    const found = findTrigger(editor, live.current.kinds);
    setTrigger((before) => {
      const same = found && before?.kind === found.kind && before.start === found.start;
      if (!found || (!typed && !same)) return null;
      return same && before.query === found.query ? before : found;
    });
  };

  const editor = useEditor({
    extensions,
    // Its rules are in the stylesheet (lurt-rich-text): a <style> element of its own
    // is what a Content Security Policy refuses.
    injectCSS: false,
    content: markdown.current,
    contentType: 'markdown',
    // The server has no document to put it in.
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    // The empty line kept after a list, a table or a code block comes with the
    // first transaction. Left to the first use, that is on iOS and Android the
    // focus in the middle of a command, such as a tap on a checkbox, which then
    // no longer fits the document and is lost.
    onMount: ({ editor }) => {
      editor.view.dispatch(
        editor.state.tr.setMeta('preventUpdate', true).setMeta('addToHistory', false),
      );
    },
    editorProps: {
      attributes: () => live.current.attributes,
      handleKeyDown: (_view, event) => live.current.keydown(event),
      handlePaste: (_view, event) => live.current.paste(event),
      // The card takes dropped files; the document only says where they go.
      handleDrop: (view, event) => {
        if (!event.dataTransfer?.types.includes('Files')) return false;
        const found = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (found) {
          editor?.commands.setTextSelection(found.pos);
          setVisited(true);
        }
        return true;
      },
      handleDOMEvents: {
        // Handled here means ProseMirror leaves the key to the browser.
        keydown: (_view, event) => event.key === 'Tab' && leaving.current,
      },
    },
    onTransaction: ({ editor, transaction }) => {
      if (transaction.getMeta('preventUpdate')) setTrigger(null);
      else refresh(editor, transaction.docChanged);
    },
    onUpdate: ({ editor }) => {
      const next = read(editor);
      if (next === markdown.current) return;
      markdown.current = next;
      setCurrent(next);
      live.current.onValueChange?.(next);
    },
    onFocus: () => setVisited(true),
    onBlur: () => setTrigger(null),
  });

  const replace = useCallback(
    (next: string) => {
      markdown.current = next;
      setCurrent(next);
      editor?.commands.setContent(next, { contentType: 'markdown', emitUpdate: false });
    },
    [editor],
  );
  // After an edit too, so a value the parent refused to change stays put.
  useEffect(() => {
    if (value === undefined || value === markdown.current) return;
    const at = editor?.state.selection.from ?? 0;
    replace(value);
    // The caret stays about where it was, not at the end.
    editor?.commands.setTextSelection(Math.min(at, editor.state.doc.content.size));
  }, [value, current, replace, editor]);

  useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable, false);
  }, [editor, editable]);

  // Before anybody has been in the text, the caret at its start says nothing.
  const [visited, setVisited] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        empty: blank(editor),
        from: editor.state.selection.from,
        // A picture or a divider picked whole has no text to format.
        to: 'node' in editor.state.selection
          ? editor.state.selection.from
          : editor.state.selection.to,
        heading2: editor.isActive('heading', { level: 2 }),
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        strikethrough: editor.isActive('strike'),
        link: editor.isActive('link'),
        code: editor.isActive('code'),
        codeBlock: editor.isActive('codeBlock'),
        quote: editor.isActive('blockquote'),
        bullet: editor.isActive('bulletList'),
        numbered: editor.isActive('orderedList'),
        task: editor.isActive('taskList'),
      },
  });

  const uploads = useUploads({
    editable,
    onUpload,
    accept,
    onUploadingChange,
    onUploaded: (result, file) => {
      if (!editor) return;
      // Nobody has been in the text: its start is no place anybody chose.
      if (!visited) editor.commands.setTextSelection(editor.state.doc.content.size);
      insertFile(editor, uploadedFile(result, file), editor.isFocused, placed);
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

  const format = (kind: BlockFormat) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    const level = { heading1: 1, heading2: 2, heading3: 3 } as const;
    if (kind === 'heading1' || kind === 'heading2' || kind === 'heading3') {
      chain.toggleHeading({ level: level[kind] });
    } else if (kind === 'bullet') chain.toggleBulletList();
    else if (kind === 'numbered') chain.toggleOrderedList();
    else if (kind === 'task') chain.toggleTaskList();
    else if (kind === 'quote') chain.toggleBlockquote();
    else if (kind === 'codeBlock') chain.toggleCodeBlock();
    else if (kind === 'divider') chain.setHorizontalRule();
    else chain.insertTable({ rows: 3, cols: 2, withHeaderRow: true });
    chain.run();
  };

  const openLink = () => {
    if (!editor || !editable) return;
    if (editor.isActive('link')) editor.commands.extendMarkRange('link');
    const { from, to } = editor.state.selection;
    setLinking({ href: String(editor.getAttributes('link').href ?? ''), from, to });
  };
  // Kept while the popover fades, so that it stays where it was.
  const [linked, setLinked] = useState({ href: '', from: 0, to: 0 });
  if (linking && linking !== linked) setLinked(linking);
  const linkRect = useCallback(() => {
    if (!editor || editor.isDestroyed) return new DOMRect();
    const end = editor.state.doc.content.size;
    const from = editor.view.coordsAtPos(Math.min(linked.from, end));
    return new DOMRect(from.left, from.top, 1, from.bottom - from.top);
  }, [editor, linked]);
  const closeLink = () => {
    setLinking(null);
    editor?.commands.focus();
  };

  /** Types a character that opens a list, apart from the word before it. */
  const openList = (character: '@' | '/') => {
    if (!editor) return;
    const { $from } = editor.state.selection;
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '\uFFFC').at(-1);
    const space = before && !/[\s\uFFFC]/.test(before) ? ' ' : '';
    editor
      .chain()
      .focus()
      .insertContent({ type: 'text', text: `${space}${character}` })
      .run();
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
    if (!editor) return;
    const { format: kind, insert } = command;
    setTrigger(null);
    editor.chain().focus().deleteRange({ from: start, to: editor.state.selection.from }).run();
    if (kind === 'mention') openList('@');
    else if (kind === 'attach') picker.current?.click();
    else if (kind) format(kind);
    else if (insert) editor.commands.insertContent(insert, { contentType: 'markdown' });
    command.onSelect?.();
  };

  const suggestions = useSuggestions({
    trigger: editable ? trigger : null,
    mentions,
    filterMentions,
    onMentionQueryChange,
    mentionsLoading,
    commands,
    labels,
    onPickMention: (mention, { start }) => {
      if (!editor) return;
      const { from, $from } = editor.state.selection;
      const after = $from.parent.textBetween(
        $from.parentOffset,
        $from.parent.content.size,
        undefined,
        '\uFFFC',
      );
      setTrigger(null);
      editor
        .chain()
        .focus()
        .insertContentAt({ from: start, to: from }, [
          { type: 'mention', attrs: { id: mention.id, label: mention.label } },
          ...(/^\s/.test(after) ? [] : [{ type: 'text', text: ' ' }]),
        ])
        .run();
    },
    onPickCommand: pickCommand,
  });
  const { menu } = suggestions;

  const [at, setAt] = useState(0);
  if (menu.open && trigger && at !== trigger.start) setAt(trigger.start);
  const rect = useCallback(() => {
    if (!editor || editor.isDestroyed) return new DOMRect();
    const box = editor.view.coordsAtPos(Math.min(at, editor.state.doc.content.size));
    return new DOMRect(box.left, box.top, 1, box.bottom - box.top);
  }, [editor, at]);
  const text = useRef<HTMLElement | null>(null);

  const floating = useSelectionToolbar({
    enabled: toolbar === 'selection' && editable && !linking,
    range: state ? { from: state.from, to: state.to } : null,
    focusText: () => editor?.commands.focus(),
  });
  const { from: selectedFrom, to: selectedTo } = floating.range;
  const selectionBox = useCallback(
    () => {
      const scroll = floating.text.ref.current;
      if (!editor || editor.isDestroyed || !scroll) return new DOMRect();
      const end = editor.state.doc.content.size;
      return selectionRect(
        editor.view.coordsAtPos(Math.min(selectedFrom, end)),
        // The side before it: the end of a line, not the start of the next.
        editor.view.coordsAtPos(Math.min(selectedTo, end), -1),
        scroll.getBoundingClientRect(),
      );
    },
    // The text and its scroll move the selection; a new function moves the toolbar.
    [editor, selectedFrom, selectedTo, current, floating.scrolled],
  );

  const keydown = (event: KeyboardEvent) => {
    leaving.current = false;
    if (event.isComposing || event.keyCode === 229) return false;
    if (suggestions.onKeyDown(event)) return true;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (event.key === 'Escape') {
      // Not stopped: a dialog around the editor still closes.
      leaving.current = true;
      return false;
    }
    if (command && key === 'enter' && onSubmit) {
      event.preventDefault();
      onSubmit(markdown.current);
      return true;
    }
    if (command && !event.altKey && editable && editor) {
      if (event.shiftKey && key === 'x') {
        event.preventDefault();
        editor.commands.toggleStrike();
        return true;
      }
      const link = key === 'k' && !event.shiftKey;
      // Elsewhere Cmd+K is left to the page, such as a command palette.
      if (link && (!editor.state.selection.empty || editor.isActive('link'))) {
        event.preventDefault();
        event.stopPropagation();
        openLink();
        return true;
      }
    }
    return false;
  };

  const paste = (event: ClipboardEvent) => {
    const files = takesFiles && event.clipboardData ? pastedFiles(event.clipboardData) : [];
    if (files.length === 0) return false;
    event.preventDefault();
    uploads.add(files);
    return true;
  };

  const invalid = Boolean(error);
  const described = [describedBy, helper || error ? messageId : ''].filter(Boolean).join(' ');

  const attributes: Record<string, string> = {
    id: textId,
    role: 'textbox',
    'aria-multiline': 'true',
    'data-editor-text': '',
    class: cn(
      textLook,
      'lurt-rich-text text-text outline-none',
      disabled && 'cursor-not-allowed text-disabled-text forced-colors:text-[GrayText]',
    ),
    style: `min-height: ${linesHigh(minRows)}`,
    ...(label && !ariaLabel ? { 'aria-labelledby': labelledBy ?? labelId } : {}),
    ...(labelledBy ? { 'aria-labelledby': labelledBy } : {}),
    ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
    ...(described ? { 'aria-describedby': described } : {}),
    ...(ariaInvalid !== undefined ? { 'aria-invalid': String(ariaInvalid) } : {}),
    ...(invalid ? { 'aria-invalid': 'true', 'data-invalid': '' } : {}),
    ...(ariaRequired !== undefined ? { 'aria-required': String(ariaRequired) } : {}),
    ...(toolbar === 'selection' ? { 'aria-keyshortcuts': 'Alt+F10' } : {}),
    ...(placeholder ? { 'aria-placeholder': placeholder } : {}),
    ...(readOnly ? { 'aria-readonly': 'true', tabindex: '0' } : {}),
    ...(disabled ? { 'aria-disabled': 'true' } : {}),
    ...(menu.open
      ? {
          'aria-autocomplete': 'list',
          'aria-controls': menu.id,
          ...(menu.activeKey !== undefined
            ? { 'aria-activedescendant': suggestionId(menu.id, menu.activeKey) }
            : {}),
        }
      : {}),
  };
  useLayoutEffect(() => {
    live.current = {
      kinds,
      onValueChange,
      taskItem: labels.taskItem,
      keydown,
      paste,
      attributes,
    };
  });
  const applied = JSON.stringify(attributes);
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return;
    text.current = editor.view.dom;
    // The same state again: the view reads its attributes anew.
    editor.view.updateState(editor.view.state);
  }, [editor, applied]);
  useLayoutEffect(() => {
    if (!editor || !ref) return;
    const element = editor.view.dom;
    if (typeof ref === 'function') {
      const cleanup = ref(element);
      return typeof cleanup === 'function' ? cleanup : () => void ref(null);
    }
    ref.current = element;
    return () => {
      ref.current = null;
    };
  }, [editor, ref]);

  // A form reset puts the first text back.
  const hidden = useRef<HTMLInputElement>(null);
  const controlled = value !== undefined;
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form || controlled) return;
    const reset = (event: Event) =>
      queueMicrotask(() => {
        if (!event.defaultPrevented) replace(defaultValue);
      });
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [controlled, defaultValue, replace]);

  const [dragging, setDragging] = useState(false);
  const handleDrag = (event: DragEvent<HTMLDivElement>) => {
    if (!onUpload || !event.dataTransfer.types.includes('Files')) return false;
    // Also while nothing can be added, or the browser would open the file.
    event.preventDefault();
    if (takesFiles) return true;
    event.dataTransfer.dropEffect = 'none';
    return false;
  };

  const tool = (
    key: keyof NonNullable<typeof state> & keyof typeof icons,
    itemLabel: string,
    onPress: () => void,
    shortcut?: string,
  ): ToolbarItem => ({
    key,
    label: itemLabel,
    icon: icons[key],
    pressed: visited && Boolean(state?.[key]),
    onPress,
    shortcut,
  });
  const mark = (command: (chain: ReturnType<Editor['chain']>) => { run: () => boolean }) => () => {
    if (editor) command(editor.chain().focus()).run();
  };
  const groups: ToolbarItem[][] = [
    [
      tool('heading2', labels.heading, () => format('heading2'), 'Control+Alt+2 Meta+Alt+2'),
      tool(
        'bold',
        labels.bold,
        mark((chain) => chain.toggleBold()),
        'Control+B Meta+B',
      ),
      tool(
        'italic',
        labels.italic,
        mark((chain) => chain.toggleItalic()),
        'Control+I Meta+I',
      ),
      tool(
        'strikethrough',
        labels.strikethrough,
        mark((chain) => chain.toggleStrike()),
        'Control+Shift+X Meta+Shift+X',
      ),
    ],
    [
      tool('link', labels.link, openLink),
      tool(
        'code',
        labels.code,
        mark((chain) => chain.toggleCode()),
        'Control+E Meta+E',
      ),
      tool('codeBlock', labels.codeBlock, () => format('codeBlock')),
    ],
    [
      tool('quote', labels.quote, () => format('quote')),
      tool('bullet', labels.bullet, () => format('bullet')),
      tool('numbered', labels.numbered, () => format('numbered')),
      tool('task', labels.task, () => format('task')),
    ],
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

  return (
    <FieldFrame
      className={className}
      helper={helper}
      error={error}
      disabled={disabled}
      messageId={messageId}
    >
      {label ? (
        <Field.Label
          id={labelId}
          aria-disabled={disabled || undefined}
          className={cn(fieldLabel, disabled && 'text-disabled-text forced-colors:text-[GrayText]')}
          onClick={() => editor?.commands.focus()}
        >
          {label}
        </Field.Label>
      ) : null}
      <div
        {...props}
        data-rich-text-editor=""
        data-dragging={dragging ? '' : undefined}
        data-invalid={invalid ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        className={cn(
          'field-border relative flex w-full min-w-0 flex-col rounded-xl motion-state',
          'data-dragging:border-accent data-dragging:bg-accent-soft',
          'forced-colors:data-dragging:outline-solid forced-colors:data-dragging:outline-[Highlight]',
        )}
        onDragEnter={(event) => {
          onDragEnter?.(event);
          if (handleDrag(event)) setDragging(true);
        }}
        onDragOver={(event) => {
          onDragOver?.(event);
          if (handleDrag(event)) setDragging(true);
        }}
        onDragLeave={(event) => {
          onDragLeave?.(event);
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          onDrop?.(event);
          setDragging(false);
          if (!handleDrag(event)) return;
          uploads.add(Array.from(event.dataTransfer.files));
        }}
      >
        {toolbar === true ? (
          <EditorToolbar
            label={labels.toolbar}
            groups={groups}
            disabled={!editable || !editor}
            controls={textId}
            className="px-1.5 pt-1.5"
          />
        ) : null}
        {/* Clipped, not hidden: a hidden box would scroll to the caret as it grows. */}
        <AutoHeight className="overflow-clip!">
          <div
            {...floating.text}
            className="relative cursor-text overflow-y-auto rounded-[inherit] [scrollbar-width:thin]"
            style={{ maxHeight: linesHigh(maxRows) }}
          >
            {placeholder && (state ? state.empty : !current) ? (
              <span
                aria-hidden
                data-placeholder=""
                className={cn(
                  textLook,
                  'pointer-events-none absolute inset-x-0 top-0 text-text-muted',
                )}
              >
                {placeholder}
              </span>
            ) : null}
            {editor ? (
              <EditorContent editor={editor} />
            ) : (
              // On the server, and until the editor is made.
              <div className={textLook} style={{ minHeight: linesHigh(minRows) }} />
            )}
          </div>
        </AutoHeight>
        {onUpload ? (
          <div className="px-2 pb-2 transition-[padding] duration-(--lurt-duration-base) ease-(--lurt-ease-standard) has-data-empty:pb-0 motion-reduce:transition-none">
            <UploadList
              uploads={uploads.uploads}
              remove={uploads.remove}
              retry={uploads.retry}
              labels={labels}
              disabled={disabled}
              finalFocus={text}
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
              editor?.commands.focus(visited ? null : 'end');
              uploads.add(files);
            }}
          />
        ) : null}
        <input ref={hidden} type="hidden" name={name} value={current} disabled={disabled} />
      </div>
      <SuggestionMenu {...menu} rect={rect} context={text} />
      {toolbar === 'selection' ? (
        <SelectionToolbar
          toolbar={floating}
          rect={selectionBox}
          context={text}
          label={labels.toolbar}
          // Without those that put something in: it would replace the selection.
          groups={groups.slice(0, -1)}
          controls={textId}
        />
      ) : null}
      <span role="status" className="sr-only">
        {suggestions.announcement}
      </span>
      <LinkPopover
        open={Boolean(linking) && editable}
        href={linked.href}
        rect={linkRect}
        labels={labels}
        onClose={closeLink}
        onApply={(href) => {
          if (!editor) return;
          const { from, to } = linked;
          const chain = editor.chain().focus().setTextSelection({ from, to });
          if (from === to) {
            // Nothing selected: the address is its own text.
            chain.insertContent({
              type: 'text',
              text: href,
              marks: [{ type: 'link', attrs: { href } }],
            });
          } else chain.setLink({ href });
          chain.run();
          setLinking(null);
        }}
        onRemove={() => {
          editor?.chain().focus().setTextSelection(linked).unsetLink().run();
          setLinking(null);
        }}
      />
    </FieldFrame>
  );
}
