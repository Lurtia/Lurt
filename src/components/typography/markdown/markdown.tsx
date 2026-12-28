import type { ComponentProps, ReactNode } from 'react';
import ReactMarkdown, { type Components, type UrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '../../../lib/cn';
import { CodeBlock } from '../../data/code-block/code-block';
import { Divider } from '../../data/divider/divider';
import { MarkdownScroll } from './markdown-scroll';
import { MarkdownTask } from './markdown-task';
import { rehypeTasks, remarkFootnotesAsText } from './plugins';
import { safeUrl } from './safe-url';

/** The level a Markdown `#` becomes; deeper ones follow and stop at `h6`. */
export type MarkdownHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A mention in the text, written as `[@Name](mention:id)`. */
export interface MarkdownMention {
  id: string;
  /** The text of the link, such as `@Ada Lovelace`. */
  label: string;
}

/** Besides these, takes every prop of a `<div>`. */
export interface MarkdownProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * The Markdown: CommonMark with tables, task lists, strikethrough and
   * autolinks. It may come from anybody: raw HTML shows as text, and only web,
   * mail, phone and relative addresses are kept.
   */
  children: string;
  /** The level of a `#`. Raise it so the text does not outrank the page. @default 2 */
  headingLevel?: MarkdownHeadingLevel;
  /**
   * Which images are loaded; another one shows as a link. A remote image tells
   * its host who read the text.
   * @default every image
   */
  allowImage?: (src: string) => boolean;
  /**
   * What a mention shows, such as the person's current name. The text of the
   * link is whatever its writer typed.
   * @default a chip with that text
   */
  renderMention?: (mention: MarkdownMention) => ReactNode;
  /**
   * Makes the boxes of task lists tickable: called with the whole text, that
   * one box changed. Without it they are read-only.
   */
  onTaskToggle?: (markdown: string) => void;
  /** Numbers the lines of code blocks. @default false */
  codeLineNumbers?: boolean;
}

const mentionScheme = 'mention:';

/** `safeUrl`, and the target of a mention for a link and nothing else. */
const transformUrl: UrlTransform = (url, key, node) =>
  key === 'href' && node.tagName === 'a' && url.startsWith(mentionScheme) ? url : safeUrl(url);

const allowedElements = [
  'a',
  'blockquote',
  'br',
  'code',
  'del',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'img',
  'input',
  'li',
  'ol',
  'p',
  'pre',
  'strong',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'ul',
];

const headings = [
  'text-heading-h3',
  'text-heading-h4',
  'text-heading-h5',
  'text-heading-h6',
  'text-heading-h6',
  'text-heading-h6 text-text-muted',
];

type Element = {
  type: string;
  value?: string;
  children?: Element[];
  properties?: { className?: unknown };
};

/** A list item remark marked as a task. */
const isTask = (node: Element) =>
  Array.isArray(node.properties?.className) && node.properties.className.includes('task-list-item');

const textOf = (node: Element): string => node.value ?? node.children?.map(textOf).join('') ?? '';

const isExternal = (href: string) => /^(https?:)?\/\//i.test(href);

const link = cn(
  'rounded-sm text-accent underline underline-offset-2 outline-hidden motion-state',
  'hover:text-accent-hover focus-visible:shadow-focus-accent',
);

/** Props are picked one by one: nothing from the text reaches the DOM unless named here. */
function TextLink({
  href,
  title,
  children,
}: {
  href?: string;
  title?: string;
  children: ReactNode;
}) {
  if (!href) return <span>{children}</span>;
  const external = isExternal(href);
  return (
    <a
      href={href}
      title={title}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer nofollow ugc' : undefined}
      className={link}
    >
      {children}
    </a>
  );
}

const list = 'flex flex-col gap-1 ps-6 [&_ol]:mt-1 [&_ul]:mt-1';
const cell = 'border-b border-table-line px-3 py-2 align-top';
const aligned = (style: ComponentProps<'td'>['style']) =>
  style?.textAlign ? { textAlign: style.textAlign } : undefined;

/** What the elements of one text need from the props of its `Markdown`. */
interface Instance extends Pick<MarkdownProps, 'allowImage' | 'renderMention' | 'onTaskToggle'> {
  markdown: string;
  headingLevel: MarkdownHeadingLevel;
  codeLineNumbers: boolean;
}

type WithInstance = { data?: { lurt?: Instance }; children?: unknown[] };

/** Puts the instance on every node. A context would keep Server Components out. */
const rehypeInstance = (instance: Instance) => () => (tree: unknown) => {
  const visit = (node: WithInstance) => {
    node.data = { ...node.data, lurt: instance };
    node.children?.forEach((child) => visit(child as WithInstance));
  };
  visit(tree as WithInstance);
};

const instanceOf = (node: unknown) => (node as WithInstance).data!.lurt!;

const heading =
  (depth: number) =>
  ({ children, node }: { children?: ReactNode; node?: unknown }) => {
    const Tag = `h${Math.min(6, instanceOf(node).headingLevel + depth - 1)}` as 'h1';
    return <Tag className={cn(headings[depth - 1], 'mt-2 text-text first:mt-0')}>{children}</Tag>;
  };

/**
 * Made once: a component made while rendering is a new one to React each time,
 * and everything in the text would lose its focus, scroll and transitions.
 */
const components: Components = {
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
  h5: heading(5),
  h6: heading(6),
  p: ({ children: content }) => <p>{content}</p>,
  strong: ({ children: content }) => <strong className="font-semibold">{content}</strong>,
  em: ({ children: content }) => <em>{content}</em>,
  del: ({ children: content }) => <del>{content}</del>,
  br: () => <br />,
  hr: () => <Divider />,
  a: ({ href, title, children: content, node }) => {
    if (!href?.startsWith(mentionScheme)) {
      return (
        <TextLink href={href} title={title}>
          {content}
        </TextLink>
      );
    }
    const { renderMention } = instanceOf(node);
    const mention = {
      id: href.slice(mentionScheme.length),
      label: node ? textOf(node as Element) : '',
    };
    if (renderMention) return renderMention(mention);
    return (
      <span
        data-mention={mention.id}
        className="rounded-sm bg-accent-soft box-decoration-clone px-1 font-medium text-accent forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]"
      >
        {mention.label}
      </span>
    );
  },
  img: ({ src, alt, title, node }) => {
    const { allowImage } = instanceOf(node);
    const url = typeof src === 'string' ? src : '';
    if (!url || (allowImage && !allowImage(url))) {
      return <TextLink href={url || undefined}>{alt || url}</TextLink>;
    }
    return (
      <img
        src={url}
        alt={alt ?? ''}
        title={title}
        loading="lazy"
        className="inline-block h-auto max-h-120 max-w-full rounded-lg"
      />
    );
  },
  code: ({ children: content }) => (
    <code className="rounded-sm bg-row box-decoration-clone px-1 py-px font-mono text-[0.9em] wrap-anywhere">
      {content}
    </code>
  ),
  pre: ({ node }) => {
    const code = node?.children[0];
    if (code?.type !== 'element') return null;
    const classes = code.properties.className;
    const language = Array.isArray(classes)
      ? String(classes[0] ?? '').replace(/^language-/, '')
      : '';
    return (
      <CodeBlock
        code={textOf(code as Element).replace(/\n$/, '')}
        language={language || undefined}
        lineNumbers={instanceOf(node).codeLineNumbers}
        // In a card or a dialog the card of the code needs an edge of its own.
        className="shadow-soft-2"
      />
    );
  },
  blockquote: ({ children: content }) => (
    <blockquote
      className={cn(
        'relative flex flex-col gap-3 ps-4 text-text-muted',
        'before:absolute before:inset-y-0 before:start-0 before:w-1 before:rounded-full before:bg-divider',
        'forced-colors:before:bg-[CanvasText]',
      )}
    >
      {content}
    </blockquote>
  ),
  ul: ({ children: content, node }) => {
    // A list of tasks only has no bullets to indent for.
    const tasks = node?.children.every(
      (child) => child.type !== 'element' || isTask(child as Element),
    );
    return <ul className={cn(list, tasks ? 'list-none ps-0.5' : 'list-disc')}>{content}</ul>;
  },
  ol: ({ children: content, start }) => (
    <ol start={start} className={cn(list, 'list-decimal')}>
      {content}
    </ol>
  ),
  // In a list that mixes them, a task has its box for a bullet.
  li: ({ children: content, node }) => (
    <li className={node && isTask(node as Element) ? 'list-none' : undefined}>{content}</li>
  ),
  input: ({ type, checked, node }) => {
    if (type !== 'checkbox') return null;
    const { markdown, onTaskToggle } = instanceOf(node);
    return (
      <MarkdownTask
        checked={Boolean(checked)}
        name={String(node?.properties.dataName ?? '')}
        markdown={markdown}
        offset={node?.properties.dataTask as number | undefined}
        onToggle={onTaskToggle}
      />
    );
  },
  table: ({ children: content }) => (
    <MarkdownScroll>
      <table className="w-max min-w-full border-collapse text-start">{content}</table>
    </MarkdownScroll>
  ),
  thead: ({ children: content }) => <thead>{content}</thead>,
  tbody: ({ children: content }) => <tbody>{content}</tbody>,
  tr: ({ children: content }) => <tr>{content}</tr>,
  th: ({ children: content, style }) => (
    <th style={aligned(style)} className={cn(cell, 'text-start text-label-sm font-semibold')}>
      {content}
    </th>
  ),
  td: ({ children: content, style }) => (
    <td style={aligned(style)} className={cell}>
      {content}
    </td>
  ),
};

/**
 * Markdown as elements of the library, never as an HTML string. A line like
 * `[@Ada](mention:ada)` is a mention. Server Components can render it.
 */
export function Markdown({
  children,
  headingLevel = 2,
  allowImage,
  renderMention,
  onTaskToggle,
  codeLineNumbers = false,
  className,
  ...props
}: MarkdownProps) {
  const instance: Instance = {
    markdown: children,
    headingLevel,
    allowImage,
    renderMention,
    onTaskToggle,
    codeLineNumbers,
  };
  return (
    <div
      {...props}
      data-markdown=""
      className={cn(
        'flex min-w-0 flex-col gap-3 text-body-md wrap-break-word text-text',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkFootnotesAsText]}
        rehypePlugins={[rehypeTasks, rehypeInstance(instance)]}
        allowedElements={allowedElements}
        unwrapDisallowed
        urlTransform={transformUrl}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
