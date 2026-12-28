// What the renderer does to the parsed text beyond GFM.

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
  const match = taskMark.exec(markdown.slice(offset));
  if (!match) return null;
  const at = offset + match[1]!.length + 1;
  return `${markdown.slice(0, at)}${checked ? 'x' : ' '}${markdown.slice(at + 1)}`;
}
