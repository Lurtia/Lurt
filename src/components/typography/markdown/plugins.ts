// What the renderer does to the parsed text beyond GFM.

import type { UrlTransform } from 'react-markdown';

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  label?: string;
  identifier?: string;
  properties?: Record<string, unknown>;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: Node[];
};

/**
 * Footnotes are not supported: their ids would clash between two texts on one
 * page. This puts back what the person wrote, `[^1]` and `[^1]: …`.
 */
export function remarkFootnotesAsText() {
  return (tree: unknown, file: { value: unknown }) => {
    const source = String(file.value);
    const asWritten = (node: Node, fallback: string) => {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      return start === undefined || end === undefined ? fallback : source.slice(start, end);
    };
    const walk = (parent: Node) => {
      parent.children?.forEach((child, index) => {
        const name = child.label ?? child.identifier;
        if (child.type === 'footnoteReference') {
          parent.children![index] = { type: 'text', value: asWritten(child, `[^${name}]`) };
        } else if (child.type === 'footnoteDefinition') {
          const value = asWritten(child, `[^${name}]:`);
          parent.children![index] = { type: 'paragraph', children: [{ type: 'text', value }] };
        } else {
          walk(child);
        }
      });
    };
    walk(tree as Node);
  };
}

/**
 * Raw HTML is text before any plugin of the caller sees the tree, so none of
 * them can turn it into elements.
 */
export function rehypeRawAsText() {
  return (tree: unknown) => {
    const visit = (node: Node) => {
      if (node.type === 'raw') node.type = 'text';
      node.children?.forEach(visit);
    };
    visit(tree as Node);
  };
}

/**
 * The properties that hold an address, on whatever element, by their name in
 * small letters: a plugin may pass on attributes as they were typed, and the
 * renderer takes `HREF` and `xlink:href` for the properties they mean.
 */
const addresses = new Map(
  [
    'action',
    'cite',
    'data',
    'formAction',
    'href',
    'manifest',
    'ping',
    'poster',
    'src',
    'xLinkHref',
  ].map((name) => [name.toLowerCase(), name]),
);

/** A list of addresses with sizes, and a page of raw HTML: no text needs them. */
const dropped = new Set(['srcset', 'imagesrcset', 'srcdoc']);

/**
 * Cleans what plugins of the caller made. The renderer checks the addresses of
 * the elements HTML knows; this checks them on every element, such as one a
 * plugin invented. A summary is a button, so a link in it keeps its words only,
 * and so does an image that would be drawn as a link.
 */
export function rehypeGuard(clean: UrlTransform, allowImage?: (src: string) => boolean) {
  return () => (tree: unknown) => {
    const visit = (node: Node, inSummary: boolean) => {
      const { properties } = node;
      if (properties) {
        for (const key of Object.keys(properties)) {
          const plain = key.toLowerCase().replace(/[-:]/g, '');
          const address = addresses.get(plain);
          if (dropped.has(plain)) delete properties[key];
          else if (address && properties[key] != null) {
            const element = node as Parameters<UrlTransform>[2];
            properties[key] = clean(String(properties[key]), address, element);
          }
        }
      }
      const summary = inSummary || node.tagName === 'summary';
      if (summary && node.children) {
        const unlinked = (child: Node): Node[] => {
          if (child.tagName === 'a') return (child.children ?? []).flatMap(unlinked);
          const { src, alt } = child.properties ?? {};
          if (child.tagName === 'img' && src && allowImage && !allowImage(String(src))) {
            return [{ type: 'text', value: String(alt || src) }];
          }
          return [child];
        };
        node.children = node.children.flatMap(unlinked);
      }
      node.children?.forEach((child) => visit(child, summary));
    };
    visit(tree as Node, false);
  };
}

/** How much of a task's text names its box. */
const TASK_NAME_MAX = 200;

/**
 * Gives each box of a task list where its item starts in the text, and the
 * item's own text as its name.
 */
export function rehypeTasks() {
  return (tree: unknown) => {
    type Task = { input?: Node; text: string };
    const visit = (element: Node, task: Task | null) => {
      if (element.tagName === 'input' && task) task.input ??= element;
      if (element.type === 'text' && task && task.text.length < TASK_NAME_MAX) {
        task.text += element.value ?? '';
      }
      const item =
        element.tagName === 'li' &&
        String(element.properties?.className ?? '').includes('task-list-item');
      // A nested list is not part of the item's name.
      const inner: Task | null = item
        ? { text: '' }
        : element.tagName === 'ul' || element.tagName === 'ol'
          ? null
          : task;
      for (const child of element.children ?? []) visit(child, inner);
      if (!item || !inner?.input) return;
      inner.input.properties = {
        ...inner.input.properties,
        dataTask: element.position?.start.offset,
        dataName: inner.text.replace(/\s+/g, ' ').trim().slice(0, TASK_NAME_MAX),
      };
    };
    visit(tree as Node, null);
  };
}

const taskMark = /^((?:[-*+]|\d{1,9}[.)])[ \t]+)\[([ xX])\]/;

/**
 * The text with the box of the item that starts at `offset` ticked or cleared,
 * or `null` when there is none there.
 */
export function setTask(markdown: string, offset: number, checked: boolean): string | null {
  // The parser drops a byte order mark, and counts from after it.
  const start = markdown.startsWith('\uFEFF') ? offset + 1 : offset;
  const match = taskMark.exec(markdown.slice(start));
  if (!match) return null;
  const at = start + match[1]!.length + 1;
  return `${markdown.slice(0, at)}${checked ? 'x' : ' '}${markdown.slice(at + 1)}`;
}
