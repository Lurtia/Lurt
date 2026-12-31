import {
  Children,
  isValidElement,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react';
import ReactMarkdown, {
  type Components,
  type ExtraProps,
  type Options,
  type UrlTransform,
} from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '../../../lib/cn';
import { CodeBlock } from '../../data/code-block/code-block';
import { Collapsible } from '../../data/collapsible/collapsible';
import { Divider } from '../../data/divider/divider';
import { MarkdownScroll } from './markdown-scroll';
import { MarkdownTask } from './markdown-task';
import { rehypeGuard, rehypeRawAsText, rehypeTasks, remarkFootnotesAsText } from './plugins';
import { safeUrl } from './safe-url';

/** The level a Markdown `#` becomes; deeper ones follow and stop at `h6`. */
export type MarkdownHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A mention in the text, written as `[@Name](mention:id)`. */
export interface MarkdownMention {
  id: string;
  /** The text of the link, such as `@Ada Lovelace`. */
  label: string;
}

/**
 * What draws an element of the text, by its tag name, in place of the library's
 * own. A component gets the element's attributes, its `children` and, as
 * `node`, its place in the tree. A name with a dash is an element of your own
 * plugin.
 */
export type MarkdownComponents = Components & {
  // Each takes the attributes its own plugin gives it.
  [element: `${string}-${string}`]: ComponentType<any> | undefined;
};

/** Besides these, takes every prop of a `<div>`. */
export interface MarkdownProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * The Markdown: CommonMark with tables, task lists, strikethrough and
   * autolinks. It may come from anybody: raw HTML shows as text, and only web,
   * mail, phone and relative addresses are kept. Plugins and `components` are
   * code of yours and are trusted.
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
  /** Names the box of a task that has no text. @default 'Task' */
  taskLabel?: string;
  /** The title of a collapsible block without a `summary`. @default 'Details' */
  detailsLabel?: string;
  /** Names the copy button of a code block. @default 'Copy code' */
  copyLabel?: string;
  /** Said once a code block has been copied. @default 'Copied' */
  copiedLabel?: string;
  /** Said when copying fails. @default 'Could not copy' */
  copyFailedLabel?: string;
  /** Names a code block that has no language or title. @default 'Code' */
  codeLabel?: string;
  /**
   * [remark](https://github.com/remarkjs/remark/blob/main/doc/plugins.md)
   * plugins, which change the parsed Markdown. They run after GFM, and cannot be
   * asynchronous.
   */
  remarkPlugins?: Options['remarkPlugins'];
  /**
   * [rehype](https://github.com/rehypejs/rehype/blob/main/doc/plugins.md)
   * plugins, which change the elements made from it. Raw HTML is text by then,
   * and the addresses of what they make are checked like any other; `srcset` and
   * `srcdoc` are dropped. They cannot be asynchronous. An element
   * that neither the library nor `components` draws leaves only its content.
   * `details` with a `summary` is a collapsible block.
   */
  rehypePlugins?: Options['rehypePlugins'];
  /**
   * Draws elements your way, such as a link with the one of your router. Define
   * the components outside of rendering, or everything they draw starts anew
   * with each render. A mention is drawn by `renderMention`, an image that
   * `allowImage` refuses as a link, and the tags are those of the text: `h1` is
   * a `#`, whatever `headingLevel` is.
   */
  components?: MarkdownComponents;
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
  // No Markdown makes these two: a plugin does.
  'details',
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
  'summary',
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

// A browser reads `\` as `/`.
const isExternal = (href: string) => /^(https?:)?[\\/]{2}/i.test(href);

const link = cn(
  'rounded-sm text-accent underline underline-offset-2 outline-hidden motion-state',
  'hover:text-accent-hover focus-visible:shadow-focus-accent',
);

/** Besides these, takes every prop of an `<a>`. */
export type MarkdownLinkProps = ComponentProps<'a'> & ExtraProps;

/**
 * A link as `Markdown` draws it, for a component of your own that changes only
 * some links: one to another site opens apart from the page, and one without an
 * address is plain text.
 */
export function MarkdownLink({ href, className, children, node: _, ...props }: MarkdownLinkProps) {
  if (!href) return <span>{children}</span>;
  const external = isExternal(href);
  return (
    <a
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer nofollow ugc' : undefined}
      {...props}
      href={href}
      className={cn(link, className)}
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
interface Instance extends Pick<
  MarkdownProps,
  | 'allowImage'
  | 'renderMention'
  | 'onTaskToggle'
  | 'components'
  | 'taskLabel'
  | 'detailsLabel'
  | 'copyLabel'
  | 'copiedLabel'
  | 'copyFailedLabel'
  | 'codeLabel'
> {
  markdown: string;
  headingLevel: MarkdownHeadingLevel;
  codeLineNumbers: boolean;
}

/**
 * The instance of every node. A context would keep Server Components out, and a
 * property of the node would reach the components of the caller, which may be
 * Client Components that cannot be given functions.
 */
const instances = new WeakMap<object, Instance>();

const rehypeInstance = (instance: Instance) => () => (tree: unknown) => {
  const visit = (node: { children?: unknown[] }) => {
    instances.set(node, instance);
    node.children?.forEach((child) => visit(child as { children?: unknown[] }));
  };
  visit(tree as { children?: unknown[] });
};

const instanceOf = (node: unknown) => instances.get(node as object)!;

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
  a: ({ href, title, children: content, node, ...attributes }) => {
    if (!href?.startsWith(mentionScheme)) {
      const Own = instanceOf(node).components?.a;
      if (Own && typeof Own !== 'string') {
        return (
          <Own {...attributes} href={href || undefined} title={title} node={node}>
            {content}
          </Own>
        );
      }
      return (
        <MarkdownLink href={href} title={title}>
          {content}
        </MarkdownLink>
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
        className="rounded-xs bg-accent-soft box-decoration-clone px-1 font-medium text-accent forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]"
      >
        {mention.label}
      </span>
    );
  },
  img: ({ src, alt, title, node, ...attributes }) => {
    const { allowImage, components: own } = instanceOf(node);
    const url = typeof src === 'string' ? src : '';
    if (!url || (allowImage && !allowImage(url))) {
      return <MarkdownLink href={url || undefined}>{alt || url}</MarkdownLink>;
    }
    const Own = own?.img;
    if (Own && typeof Own !== 'string') {
      return <Own {...attributes} src={url} alt={alt} title={title} node={node} />;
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
    <code className="rounded-xs bg-row box-decoration-clone px-1 py-px font-mono text-[0.9em] wrap-anywhere">
      {content}
    </code>
  ),
  pre: ({ node }) => {
    const code = node?.children[0];
    if (code?.type !== 'element') return null;
    const classes = code.properties.className;
    // A plugin that highlights puts classes of its own before it.
    const language = Array.isArray(classes)
      ? classes
          .map(String)
          .find((name) => name.startsWith('language-'))
          ?.slice('language-'.length)
      : undefined;
    const instance = instanceOf(node);
    return (
      <CodeBlock
        code={textOf(code as Element).replace(/\n$/, '')}
        language={language || undefined}
        lineNumbers={instance.codeLineNumbers}
        copyLabel={instance.copyLabel}
        copiedLabel={instance.copiedLabel}
        copyFailedLabel={instance.copyFailedLabel}
        codeLabel={instance.codeLabel}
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
    const { markdown, onTaskToggle, taskLabel } = instanceOf(node);
    return (
      <MarkdownTask
        checked={Boolean(checked)}
        name={String(node?.properties.dataName ?? '') || (taskLabel ?? 'Task')}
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
  details: ({ children: content, node }) => {
    const parts = Children.toArray(content);
    // By the node: a summary of the caller's own is one too.
    const at = parts.findIndex(
      (part) => isValidElement<ExtraProps>(part) && part.props.node?.tagName === 'summary',
    );
    return (
      <Collapsible
        variant="tile"
        title={at === -1 ? (instanceOf(node).detailsLabel ?? 'Details') : parts[at]}
        defaultOpen={Boolean(node?.properties.open)}
        // What is closed is still in the page, as in a `<details>`.
        keepMounted
      >
        <div className="flex flex-col gap-3 px-3 pt-1 pb-2">
          {parts.filter((_, index) => index !== at)}
        </div>
      </Collapsible>
    );
  },
  summary: ({ children: content }) => <>{content}</>,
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
  taskLabel,
  detailsLabel,
  copyLabel,
  copiedLabel,
  copyFailedLabel,
  codeLabel,
  remarkPlugins,
  rehypePlugins,
  components: ownProp,
  className,
  ...props
}: MarkdownProps) {
  // One that is `undefined` is not yours to draw, nor does it let its element in.
  const own =
    ownProp &&
    (Object.fromEntries(
      Object.entries(ownProp).filter(([, component]) => component),
    ) as MarkdownComponents);
  const instance: Instance = {
    markdown: children,
    headingLevel,
    allowImage,
    renderMention,
    onTaskToggle,
    codeLineNumbers,
    taskLabel,
    detailsLabel,
    copyLabel,
    copiedLabel,
    copyFailedLabel,
    codeLabel,
    components: own,
  };
  // The built-in link and image decide themselves when yours are asked.
  const drawn = own ? { ...components, ...own, a: components.a, img: components.img } : components;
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
        remarkPlugins={[remarkGfm, remarkFootnotesAsText, ...(remarkPlugins ?? [])]}
        rehypePlugins={[
          rehypeRawAsText,
          ...(rehypePlugins ?? []),
          rehypeGuard(transformUrl, allowImage),
          rehypeTasks,
          rehypeInstance(instance),
        ]}
        allowedElements={own ? [...allowedElements, ...Object.keys(own)] : allowedElements}
        unwrapDisallowed
        urlTransform={transformUrl}
        components={drawn}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
