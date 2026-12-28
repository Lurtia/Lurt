'use client';

import { Paperclip, Send } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

import { matchesAccept } from '../../../lib/accept';
import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { IconButton } from '../../forms/button/icon-button';
import { AutoHeight } from '../../forms/field/auto-height';
import { LoadingLine } from '../../forms/field/loading-line';
import { useControlPress } from '../../forms/field/use-control-press';
import { useTagAnnouncement } from '../../forms/tags-input/tag-row';
import { TagGroup } from '../tag/tag-group';
import { AttachmentPill } from './attachment-pill';
import { pastedFiles } from './files';
import { quietButton } from './quiet-button';

/** A file waiting to be sent. The composer only shows it: uploading it is yours. */
export interface ChatComposerAttachment {
  /** Tells the attachment from the others, so one may be there twice by name. */
  id: string;
  /** Shown on its pill. */
  name: string;
  /** The file itself. Set on those the composer adds; leave it out for one from elsewhere. */
  file?: File;
}

/** What `onSend` is given. */
export interface ChatComposerMessage {
  /** The text as typed, not trimmed. */
  text: string;
  attachments: ChatComposerAttachment[];
}

/**
 * Besides these, takes every prop of a `<textarea>` but `rows`, `cols` and
 * `form`, and they go on the textarea. It is named "Message" unless you give it
 * an `aria-label` or `aria-labelledby`, or another `placeholder`.
 */
export interface ChatComposerProps extends Omit<
  ComponentProps<'textarea'>,
  'children' | 'value' | 'defaultValue' | 'rows' | 'cols' | 'form'
> {
  /** Goes on the card, which is the outermost element. */
  className?: string;
  /** Goes on the card. */
  style?: ComponentProps<'textarea'>['style'];
  /** The text. */
  value?: string;
  /** The text at first, and after a form reset. @default '' */
  defaultValue?: string;
  /** Called with the new text as it is typed, and with `''` once it is sent. */
  onValueChange?: (value: string) => void;
  /** The files waiting to be sent. */
  attachments?: readonly ChatComposerAttachment[];
  /** The files at first, and after a form reset. @default [] */
  defaultAttachments?: readonly ChatComposerAttachment[];
  /**
   * Called with the new list when files are picked, pasted or dropped, when one
   * is removed, and without those that were sent.
   */
  onAttachmentsChange?: (attachments: ChatComposerAttachment[]) => void;
  /**
   * Called to send the message. The composer then empties. Return a promise to
   * hold the message while it is on its way: it shows the loading line, cannot
   * be edited or sent again, empties when the promise resolves and keeps the
   * message when it rejects. Saying why it failed is yours.
   */
  onSend?: (message: ChatComposerMessage) => void | PromiseLike<unknown>;
  /**
   * Enter sends and Shift+Enter makes a new line. With `false`, Enter makes a
   * new line. Ctrl+Enter and Cmd+Enter send either way.
   * @default true
   */
  sendOnEnter?: boolean;
  /** How many lines the text grows to before it scrolls. @default 6 */
  maxRows?: number;
  /**
   * Offers the button that picks files, and takes them when pasted or dropped.
   * @default true
   */
  attachable?: boolean;
  /** Which files may be attached, as on `<input type="file">`. */
  accept?: string;
  /** More than one file at a time. With `false`, a new one takes the old one's place. @default true */
  multiple?: boolean;
  /**
   * The name the attached files are submitted under, with the form's data.
   * Without it they are not part of it.
   */
  attachmentsName?: string;
  /**
   * A message is on its way: shows the loading line, and nothing can be sent.
   * The text can still be edited.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says
   * nothing.
   * @default 'Sending'
   */
  loadingLabel?: string;
  /** @default 'Message' */
  placeholder?: string;
  /** Names the button that picks files. @default 'Attach file' */
  attachLabel?: string;
  /** Names the send button. @default 'Send message' */
  sendLabel?: string;
  /** What the X of an attachment does, said before its name. @default 'Remove' */
  removeLabel?: string;
  /** Names the list of attachments. @default 'Attachments' */
  attachmentsLabel?: string;
  /** Tells screen readers which files were attached. @default (names) => `${names.join(', ')} attached` */
  addedMessage?: (names: string[]) => string;
  /** Tells screen readers which files were removed. @default (names) => `${names.join(', ')} removed` */
  removedMessage?: (names: string[]) => string;
  /**
   * Go on the `<form>` the composer is: `action`, `onSubmit`, `onReset`, `ref`
   * and the like. `onSubmit` runs only when there is something to send; call
   * `preventDefault()` in it to take over, and nothing is sent or emptied. With
   * an `action` the form is submitted as usual, after `onSend`.
   */
  formProps?: Omit<ComponentProps<'form'>, 'children' | 'className' | 'style'>;
  /** The textarea. */
  ref?: ComponentProps<'textarea'>['ref'];
}

const none: readonly ChatComposerAttachment[] = [];
const attached = (names: string[]) => `${names.join(', ')} attached`;
const removed = (names: string[]) => `${names.join(', ')} removed`;

/** One attachment in the list the announcement compares. */
const entry = ({ id, name }: ChatComposerAttachment) => `${id}\n${name}`;
const nameOf = (value: string) => value.slice(value.indexOf('\n') + 1);

/** The line of `text-body-md`, and the 2px above and below the text. */
const linesHigh = (rows: number) => `${rows * 1.25 + 0.25}rem`;

/** Text set the way the textarea sets it, so that it wraps in the same places. */
const textLook = 'py-0.5 text-body-md whitespace-pre-wrap wrap-break-word';

/** A sent text, fading where it stood. */
function Sent({
  text,
  maxHeight,
  onDone,
}: {
  text: string;
  maxHeight: string;
  onDone: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });
  useLayoutEffect(() => {
    const element = ref.current!;
    if (typeof element.animate !== 'function') return done.current();
    const animation = element.animate([{ opacity: 1 }, { opacity: 0 }], {
      ...motionTiming(element, 'fast', 'exit'),
      fill: 'forwards',
    });
    animation.finished.then(
      () => done.current(),
      () => {},
    );
    return () => animation.cancel();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      data-sent=""
      // The last lines, as a textarea scrolled to the caret shows them.
      className={cn(
        textLook,
        'pointer-events-none absolute inset-x-0 bottom-1 flex flex-col justify-end overflow-hidden text-text',
      )}
      style={{ maxHeight }}
    >
      <span className="shrink-0">{text}</span>
    </div>
  );
}

/**
 * The text box of a chat: a button that attaches files, a text area that grows
 * with what is typed, and the send button, which lights up once there is
 * something to send. Attached files are listed above.
 *
 * It is a `<form>` of its own, so do not put it inside another one. Enter sends.
 * Text of only spaces is not sent, unless files go with it. With `readOnly`
 * nothing can be changed, though what is there can be sent.
 */
export function ChatComposer({
  className,
  style,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  attachments: attachmentsProp,
  defaultAttachments = none,
  onAttachmentsChange,
  onSend,
  sendOnEnter = true,
  maxRows = 6,
  attachable = true,
  accept,
  multiple = true,
  attachmentsName,
  loading = false,
  loadingLabel = 'Sending',
  placeholder = 'Message',
  disabled = false,
  readOnly = false,
  attachLabel = 'Attach file',
  sendLabel = 'Send message',
  removeLabel = 'Remove',
  attachmentsLabel = 'Attachments',
  addedMessage = attached,
  removedMessage = removed,
  formProps,
  ref,
  onChange,
  onKeyDown,
  onPaste,
  enterKeyHint,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-busy': ariaBusy,
  ...props
}: ChatComposerProps) {
  const id = useId();
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const [ownText, setOwnText] = useState(defaultValue);
  const text = valueProp ?? ownText;
  const [ownAttachments, setOwnAttachments] = useState(defaultAttachments);
  const attachments = attachmentsProp ?? ownAttachments;
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);

  // A text that empties without being typed away, as on sending, fades out.
  const [seen, setSeen] = useState(text);
  const [typed, setTyped] = useState(text);
  const [sent, setSent] = useState('');
  if (text !== seen) {
    setSeen(text);
    setTyped(text);
    setSent(text === '' && typed !== '' ? seen : '');
  }

  const busy = loading || pending;
  const locked = disabled || readOnly || pending;
  const something = text.trim() !== '' || attachments.length > 0;
  const canSend = something && !disabled && !busy;

  const [announcement, request] = useTagAnnouncement(
    attachments.map(entry),
    addedMessage,
    removedMessage,
    nameOf,
  );

  const setText = (next: string) => {
    setOwnText(next);
    onValueChange?.(next);
  };
  const setAttachments = (next: ChatComposerAttachment[]) => {
    setOwnAttachments(next);
    onAttachmentsChange?.(next);
  };

  // What a promise that resolves later finds here.
  const latest = useRef({ text, attachments, setText, setAttachments });
  useLayoutEffect(() => {
    latest.current = { text, attachments, setText, setAttachments };
  });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const sending = useRef(false);

  const textareaRef = useCallback(
    (element: HTMLTextAreaElement | null) => {
      textarea.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );

  // What was typed into the server's markup before this took over.
  useLayoutEffect(() => {
    const element = textarea.current!;
    if (valueProp === undefined && element.value !== ownText) {
      setOwnText(element.value);
      setTyped(element.value);
      setSeen(element.value);
    }
  }, []);

  // Files are not in any input of the form: they are added to its data.
  const files = useRef(attachments);
  useLayoutEffect(() => {
    files.current = attachments;
  });
  useEffect(() => {
    const element = textarea.current!;
    const form = element.form;
    if (!form || !attachmentsName) return;
    const add = (event: FormDataEvent) => {
      if (element.matches(':disabled')) return;
      for (const { file } of files.current) {
        if (file) event.formData.append(attachmentsName, file);
      }
    };
    form.addEventListener('formdata', add);
    return () => form.removeEventListener('formdata', add);
  }, [attachmentsName]);

  // A file added below what is shown is scrolled to.
  const list = useRef<HTMLDivElement>(null);
  const count = useRef(attachments.length);
  useLayoutEffect(() => {
    const element = list.current!;
    const grew = attachments.length > count.current;
    count.current = attachments.length;
    if (!grew || !element.scrollTo) return;
    let cancelled = false;
    // Once the row has its full height.
    const running = element.getAnimations?.({ subtree: true }) ?? [];
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (cancelled) return;
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
      element.scrollTo({ top: element.scrollHeight, behavior });
    });
    return () => {
      cancelled = true;
    };
  }, [attachments.length]);

  const focusText = () => textarea.current!.focus({ preventScroll: true });
  const canAttach = () => attachable && !locked && !textarea.current!.matches(':disabled');

  const added = useRef(0);
  const attach = (picked: File[]) => {
    const next = picked
      .filter((file) => matchesAccept(file, accept))
      .map((file) => ({ id: `${id}${++added.current}`, name: file.name, file }));
    if (next.length === 0) return;
    const all = multiple ? [...attachments, ...next] : next.slice(0, 1);
    request(all.map(entry));
    setAttachments(all);
  };

  /** A finger on a button leaves the keyboard of a phone as it is. */
  const touched = useRef(false);
  const remove = (attachment: ChatComposerAttachment, event: MouseEvent<HTMLElement>) => {
    const next = attachments.filter((other) => other.id !== attachment.id);
    request(next.map(entry));
    // A click from a key has no detail.
    if (!touched.current || event.detail === 0) focusText();
    setAttachments(next);
  };

  /** Takes what was sent out of the composer, and leaves what came since. */
  const clear = (message: ChatComposerMessage) => {
    const now = latest.current;
    if (now.text === message.text) now.setText('');
    if (message.attachments.length > 0) {
      const gone = new Set(message.attachments.map((attachment) => attachment.id));
      now.setAttachments(now.attachments.filter((attachment) => !gone.has(attachment.id)));
    }
  };

  const release = () => {
    sending.current = false;
    if (mounted.current) setPending(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!canSend || sending.current || textarea.current!.matches(':disabled')) {
      event.preventDefault();
      return;
    }
    formProps?.onSubmit?.(event as Parameters<NonNullable<typeof formProps.onSubmit>>[0]);
    if (event.defaultPrevented) return;
    // With an action the form is on its way somewhere, and resets as forms do.
    const own = formProps?.action === undefined;
    if (own) event.preventDefault();
    focusText();
    const message = { text, attachments: [...attachments] };
    const result = onSend?.(message);
    if (!own) return;
    if (typeof result?.then !== 'function') return clear(message);
    sending.current = true;
    setPending(true);
    result.then(
      () => {
        if (mounted.current) clear(message);
        release();
      },
      () => release(),
    );
  };

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    formProps?.onReset?.(event as Parameters<NonNullable<typeof formProps.onReset>>[0]);
    if (event.defaultPrevented) return;
    setOwnText(defaultValue);
    setOwnAttachments(defaultAttachments);
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange?.(event);
    setTyped(event.target.value);
    setText(event.target.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    // The Enter that ends a composition belongs to the input method; Safari
    // sends it after the composition has ended, with the code 229.
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key !== 'Enter') return;
    const modified = event.ctrlKey || event.metaKey;
    if (!modified && (!sendOnEnter || event.shiftKey || event.altKey)) return;
    // Also with nothing to send: the field does not fill with empty lines.
    event.preventDefault();
    if (canSend) event.currentTarget.form!.requestSubmit();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented || !canAttach()) return;
    const pasted = pastedFiles(event.clipboardData);
    if (pasted.length === 0) return;
    event.preventDefault();
    attach(pasted);
  };

  const press = useControlPress('textarea');

  const handleDrag = (event: DragEvent<HTMLFormElement>) => {
    if (!event.dataTransfer.types.includes('Files') || !attachable) return false;
    // Also while nothing can be attached, or the browser would open the file and
    // leave the page, with the message that is on its way.
    event.preventDefault();
    if (canAttach()) return true;
    event.dataTransfer.dropEffect = 'none';
    return false;
  };

  return (
    <form
      {...formProps}
      data-chat-composer=""
      data-attaching={attachments.length > 0 ? '' : undefined}
      data-dragging={dragging ? '' : undefined}
      className={cn(
        'chat-composer relative flex w-full min-w-0 cursor-text flex-col p-1.5 shadow-soft-4',
        // The loading line is placed from the outer edge: there is no border.
        '[--field-loading-edge:0px]',
        'has-[textarea:disabled]:cursor-not-allowed',
        className,
      )}
      style={style}
      onSubmit={handleSubmit}
      onReset={handleReset}
      onMouseDown={(event) => {
        formProps?.onMouseDown?.(event);
        // A press on the scrollbar of the files lands on their box: taking it
        // would stop the drag.
        if (!event.defaultPrevented && event.target !== list.current) press.onMouseDown(event);
      }}
      onClick={(event) => {
        formProps?.onClick?.(event);
        press.onClick(event);
      }}
      onPointerDown={(event) => {
        formProps?.onPointerDown?.(event);
        touched.current = event.pointerType === 'touch';
      }}
      onDragEnter={(event) => {
        formProps?.onDragEnter?.(event);
        if (handleDrag(event)) setDragging(true);
      }}
      onDragOver={(event) => {
        formProps?.onDragOver?.(event);
        if (handleDrag(event)) setDragging(true);
      }}
      onDragLeave={(event) => {
        formProps?.onDragLeave?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        formProps?.onDrop?.(event);
        setDragging(false);
        if (!handleDrag(event)) return;
        attach(Array.from(event.dataTransfer.files));
        focusText();
      }}
    >
      {/* The gap under the files is outside what scrolls, so they never touch the text. */}
      <div className="chat-composer-files">
        {/* Three rows of files and a glimpse of the next; the rest scroll. */}
        <div ref={list} className="max-h-[162px] overflow-y-auto [scrollbar-width:thin]">
          <TagGroup
            role={attachments.length > 0 ? 'list' : 'presentation'}
            aria-label={attachments.length > 0 ? attachmentsLabel : undefined}
            // Clipped, so a pill on its way in or out stays off the text.
            className="overflow-clip"
          >
          {attachments.map((attachment) => (
            <AttachmentPill
              key={attachment.id}
              name={attachment.name}
              removeLabel={removeLabel}
              disabled={locked}
              onRemove={(event) => remove(attachment, event)}
            />
          ))}
          </TagGroup>
        </div>
      </div>
      {/* The buttons stay with the last line as the text grows. */}
      <div className="flex items-end gap-1.5">
        {attachable ? (
          <IconButton
            aria-label={attachLabel}
            variant="ghost"
            className={quietButton}
            disabled={locked}
            // A pointer does not take focus from the text.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => picker.current!.click()}
          >
            <Paperclip />
          </IconButton>
        ) : null}
        <div data-composer-text="" className={cn('min-w-0 flex-1', !attachable && 'ps-2.5')}>
          {/* The last line keeps its place while the height eases. */}
          <AutoHeight className="flex flex-col justify-end *:shrink-0">
            <div className="relative grid grid-cols-[minmax(0,1fr)] py-1">
              {/* As high as the text, which is what the textarea then is. */}
              <div
                aria-hidden
                data-sizer=""
                className={cn(textLook, 'invisible col-start-1 row-start-1 overflow-hidden')}
                style={{ maxHeight: linesHigh(maxRows) }}
              >
                {`${text || placeholder}\u200b`}
              </div>
              <textarea
                {...props}
                ref={textareaRef}
                rows={1}
                value={text}
                placeholder={placeholder}
                disabled={disabled}
                readOnly={readOnly || pending}
                enterKeyHint={enterKeyHint ?? (sendOnEnter ? 'send' : 'enter')}
                aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : placeholder || 'Message')}
                aria-labelledby={ariaLabelledBy}
                aria-busy={busy || ariaBusy}
                data-clearing={sent ? '' : undefined}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                className={cn(
                  textLook,
                  // outline-none, not outline-hidden: the card shows focus.
                  'col-start-1 row-start-1 block h-full w-full resize-none overflow-y-auto bg-transparent text-text outline-none',
                  'field-text-motion [scrollbar-width:thin] chat-composer-input',
                  'disabled:cursor-not-allowed disabled:text-disabled-text',
                  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
                )}
              />
              {sent ? (
                <Sent text={sent} maxHeight={linesHigh(maxRows)} onDone={() => setSent('')} />
              ) : null}
            </div>
          </AutoHeight>
        </div>
        <IconButton
          type="submit"
          aria-label={sendLabel}
          variant={something ? 'primary' : 'secondary'}
          disabled={disabled}
          aria-disabled={disabled || !canSend || undefined}
          className={cn(
            // Not `disabled`, so it keeps its place in the Tab order.
            !canSend &&
              (something
                ? 'not-data-disabled:hover:bg-accent not-data-disabled:active:bg-accent'
                : 'not-data-disabled:hover:bg-button-secondary not-data-disabled:active:bg-button-secondary'),
            !canSend && (busy ? 'cursor-progress' : 'cursor-default'),
            // Disabled by a <fieldset>, which only the element knows of.
            'disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none',
            'forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:outline-[GrayText]',
            'forced-colors:aria-disabled:focus-visible:outline-[Highlight]',
          )}
          // The textarea keeps focus, and a phone its keyboard.
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            if (canSend) return;
            event.preventDefault();
            focusText();
          }}
        >
          <Send className="rtl:-scale-x-100" />
        </IconButton>
      </div>
      <LoadingLine loading={busy} label={loadingLabel} area="[data-composer-text]" />
      {attachable ? (
        <input
          ref={picker}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(event) => {
            attach(Array.from(event.target.files ?? []));
            // The same file can be picked again after it is removed.
            event.target.value = '';
          }}
          // Opening the picker is a click on this input, not on the card.
          onClick={(event) => event.stopPropagation()}
        />
      ) : null}
      <span role="status" data-composer-announcement="" className="sr-only">
        {announcement}
      </span>
    </form>
  );
}
