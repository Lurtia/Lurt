'use client';

import type { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Check, Copy, FileText, X } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { IconButton } from '../../forms/button/icon-button';
import { AutoHeight } from '../../forms/field/auto-height';
import { Tab, Tabs, TabsList, TabsPanel } from '../../navigation/tabs/tabs';
import { useScrollTabStop } from '../../overlays/drawer/use-scroll-tab-stop';
import { quietButton } from '../chat-composer/quiet-button';
import { highlight, type TokenKind } from './highlight';

/** The Figma `Type` of a code block. */
export type CodeBlockVariant = 'file' | 'tabs' | 'command';

/** One of the alternatives of a tabbed block, such as a package manager. */
export interface CodeBlockTab {
  /** Tells the tab from the others. */
  value: string;
  /** Shown on the tab. */
  label: ReactNode;
  /** Shown while the tab is selected, and what the copy button copies. */
  code: string;
  /** The language of this tab, when it is not that of the block. */
  language?: string;
}

/** Besides these, takes every prop of a `<div>`, which is the card. */
export interface CodeBlockProps extends Omit<
  ComponentProps<'div'>,
  'children' | 'title' | 'onCopy'
> {
  /** The code, shown and copied as it is. */
  code?: string;
  /**
   * What the code is written in, such as `tsx` or `bash`, which colors it. A
   * language it does not know is shown plain.
   * @default 'bash' for `variant="command"`
   */
  language?: string;
  /** The file name or another title above the code. Without it the language is named. */
  title?: ReactNode;
  /** The icon beside the title. */
  icon?: ReactNode;
  /**
   * `file` has a title over the code, `tabs` offers the alternatives of `tabs`,
   * `command` is one line with no title.
   * @default 'tabs' when `tabs` is given, else 'file'
   */
  variant?: CodeBlockVariant;
  /** The alternatives of a `tabs` block. */
  tabs?: readonly CodeBlockTab[];
  /** The selected tab. */
  value?: string;
  /** The tab selected at first. @default the first one */
  defaultValue?: string;
  /** Called with the tab as it is picked. `eventDetails.cancel()` refuses it. */
  onValueChange?: (value: string, eventDetails: BaseTabs.Root.ChangeEventDetails) => void;
  /** Names the list of tabs. @default 'Variants' */
  tabsLabel?: string;
  /** Numbers the lines. @default true for `variant="file"` */
  lineNumbers?: boolean;
  /** Offers the copy button. @default true */
  copyable?: boolean;
  /** Called with what was copied. */
  onCopy?: (code: string) => void;
  /** Names the copy button. @default 'Copy code' */
  copyLabel?: string;
  /** Shown and announced after copying. @default 'Copied' */
  copiedLabel?: string;
  /** Shown and announced when the browser refuses. @default 'Could not copy' */
  copyFailedLabel?: string;
  /** Names the code for a screen reader. @default 'Code' */
  codeLabel?: string;
}

const colors: Record<TokenKind, string> = {
  comment: 'text-text-muted italic',
  string: 'text-success',
  number: 'text-info',
  keyword: 'text-accent',
  added: 'text-success',
  removed: 'text-danger',
};

/** How long "Copied" stays. */
const COPIED_MS = 2000;

/** The code itself. It scrolls sideways, and its height follows what it holds. */
function Code({
  code,
  language,
  lineNumbers,
  label,
  bare,
}: {
  code: string;
  language: string | undefined;
  lineNumbers: boolean;
  label: string;
  /** Without the filled box around it, as a command is drawn. */
  bare?: boolean;
}) {
  const scroll = useScrollTabStop({ sideways: true });
  const tokens = language ? highlight(code, language) : null;
  // A newline at the end would draw as nothing but still count as a line.
  const lines = code.replace(/\n$/, '').split('\n').length;

  return (
    <div
      className={cn('min-w-0', !bare && 'overflow-clip rounded-lg bg-row')}
      // Code reads from the left in any language around it.
      dir="ltr"
    >
      <AutoHeight>
        <div
          ref={scroll}
          role="group"
          aria-label={label}
          data-code-scroll=""
          className={cn(
            'flex overflow-x-auto outline-hidden motion-state [scrollbar-width:thin]',
            'focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-shadow-focus-accent)]',
            'forced-colors:focus-visible:-outline-offset-4',
            'font-mono text-code-sm leading-[22px] text-text',
            'rounded-lg',
            bare ? 'py-[calc(--spacing(1)+1px)] ps-3' : 'p-3.5',
          )}
        >
          {lineNumbers ? (
            <span
              aria-hidden
              className="w-7 shrink-0 text-code-xs leading-[22px] whitespace-pre text-text-muted select-none"
            >
              {Array.from({ length: lines }, (_, index) => index + 1).join('\n')}
            </span>
          ) : null}
          <pre className="m-0 min-w-max flex-1 font-mono">
            <code className="font-mono">
              {tokens
                ? tokens.map((token, index) =>
                    token.kind ? (
                      <span key={index} data-token={token.kind} className={colors[token.kind]}>
                        {token.text}
                      </span>
                    ) : (
                      token.text
                    ),
                  )
                : code}
            </code>
          </pre>
        </div>
      </AutoHeight>
    </div>
  );
}

/**
 * Code or a command in a card, with a button that copies it. A `file` block has
 * a title over the code, `tabs` offers alternatives such as package managers,
 * and a `command` is a single line.
 */
export function CodeBlock({
  code = '',
  language,
  title,
  icon,
  variant: variantProp,
  tabs,
  value: valueProp,
  defaultValue,
  onValueChange,
  tabsLabel = 'Variants',
  lineNumbers,
  copyable = true,
  onCopy,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  copyFailedLabel = 'Could not copy',
  codeLabel = 'Code',
  className,
  ...props
}: CodeBlockProps) {
  const variant = variantProp ?? (tabs ? 'tabs' : 'file');
  const [ownValue, setOwnValue] = useState(defaultValue ?? tabs?.[0]?.value);
  const value = valueProp ?? ownValue;
  const active =
    variant === 'tabs' ? (tabs?.find((tab) => tab.value === value) ?? tabs?.[0]) : null;
  const shown = active ? active.code : code;
  const numbered = lineNumbers ?? variant === 'file';

  const [result, setResult] = useState<{ copied: boolean; on: boolean }>({
    copied: true,
    on: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const report = (copied: boolean) => {
    clearTimeout(timer.current);
    setResult({ copied, on: true });
    timer.current = setTimeout(() => setResult({ copied, on: false }), COPIED_MS);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown);
    } catch {
      return report(false);
    }
    report(true);
    onCopy?.(shown);
  };
  const done = result.on && result.copied;

  const button = copyable ? (
    <IconButton variant="ghost" className={quietButton} aria-label={copyLabel} onClick={copy}>
      {done ? <Check key="check" /> : <Copy key="copy" />}
    </IconButton>
  ) : null;

  return (
    <div
      {...props}
      data-code-block={variant}
      className={cn(
        'relative flex w-full min-w-0 flex-col gap-surface rounded-xl bg-surface-raised p-surface text-start shadow-soft-4',
        'forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
        className,
      )}
    >
      {variant === 'tabs' && tabs ? (
        <Tabs
          variant="pill"
          value={active?.value}
          onValueChange={(next, details) => {
            onValueChange?.(next as string, details);
            if (!details.isCanceled) setOwnValue(next as string);
          }}
          className="w-full justify-items-stretch gap-y-2"
        >
          <TabsList
            aria-label={tabsLabel}
            activateOnFocus
            className="ms-2 max-w-[calc(100%-3rem)] gap-0.5 justify-self-start bg-row"
          >
            {tabs.map((tab) => (
              <Tab key={tab.value} value={tab.value} className="h-7 px-3 text-label-xs">
                {tab.label}
              </Tab>
            ))}
          </TabsList>
          <span className="col-start-1 row-start-1 self-center justify-self-end">{button}</span>
          {tabs.map((tab) => (
            <TabsPanel key={tab.value} value={tab.value} className="min-w-0">
              <Code
                code={tab.code}
                language={tab.language ?? language}
                lineNumbers={numbered}
                label={codeLabel}
              />
            </TabsPanel>
          ))}
        </Tabs>
      ) : variant === 'command' ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Code
              code={code}
              language={language ?? 'bash'}
              lineNumbers={false}
              label={codeLabel}
              bare
            />
          </div>
          {button}
        </div>
      ) : (
        <>
          <div className="flex min-h-8 items-center gap-2 ps-2">
            {title !== undefined ? (
              <span
                aria-hidden
                className="grid size-4 shrink-0 place-items-center text-text-muted [&_svg]:size-4"
              >
                {icon ?? <FileText />}
              </span>
            ) : null}
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-label-sm font-semibold',
                title === undefined ? 'text-text-muted' : 'text-text',
              )}
            >
              {title ?? language}
            </span>
            {button}
          </div>
          <Code code={code} language={language} lineNumbers={numbered} label={codeLabel} />
        </>
      )}
      {copyable ? (
        <span
          role="status"
          className={cn(
            'pointer-events-none absolute end-2 z-10 flex justify-end',
            variant === 'command' ? 'top-full mt-1' : 'top-12',
          )}
        >
          <Presence present={result.on}>
            <span
              data-copied=""
              className={cn(
                'flex h-9 items-center gap-2 rounded-control bg-text ps-3.5 pe-4 text-label-sm font-semibold whitespace-nowrap text-bg motion-from-top',
                'shadow-float-label forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
              )}
            >
              {result.copied ? (
                <Check aria-hidden className="size-3.5" />
              ) : (
                <X aria-hidden className="size-3.5" />
              )}
              {result.copied ? copiedLabel : copyFailedLabel}
            </span>
          </Presence>
        </span>
      ) : null}
    </div>
  );
}
