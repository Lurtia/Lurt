// What the editor's document is made of. Only what Markdown can say: what is
// typed, pasted or set as the value comes back out as the same Markdown.

import { mergeAttributes, Node, type Extensions } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { renderTableToMarkdown, Table, TableKit } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';

import { mentionMarkdown } from '../editor/markdown-syntax';

const mentionPattern = /^\[@((?:\\.|[^\\\]\n])*)\]\(mention:([^\s()]+)\)/;

/**
 * A quote holds a line at least. Tiptap reads a lone `>`, which an empty quote
 * is written as, into a quote that nothing can be typed in.
 */
const Starter = StarterKit.extend({
  addExtensions() {
    return (this.parent?.() ?? []).map((extension) =>
      extension.name !== 'blockquote'
        ? extension
        : (extension as Node).extend({
            parseMarkdown: (token, helpers) => {
              const parse = helpers.parseBlockChildren ?? helpers.parseChildren;
              const content = parse(token.tokens ?? []);
              return helpers.createNode(
                'blockquote',
                undefined,
                content.length > 0 ? content : [helpers.createNode('paragraph')],
              );
            },
          }),
    );
  },
});

/** A mention is one thing: it is deleted whole, and its name cannot be edited. */
const Mention = Node.create({
  name: 'mention',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-mention'),
        renderHTML: ({ id }) => ({ 'data-mention': id }),
      },
      label: {
        default: '',
        parseHTML: (element) => element.textContent?.replace(/^@/, ''),
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML: () => [{ tag: 'span[data-mention]' }],
  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), `@${node.attrs.label}`];
  },
  renderText: ({ node }) => `@${node.attrs.label}`,

  markdownTokenName: 'lurtMention',
  markdownTokenizer: {
    name: 'lurtMention',
    level: 'inline',
    start: '[@',
    tokenize(source) {
      const match = mentionPattern.exec(source);
      if (!match) return undefined;
      const [raw, label = '', id] = match;
      return { type: 'lurtMention', raw, id, label: label.replace(/\\(.)/g, '$1') };
    },
  },
  parseMarkdown: (token, helpers) =>
    helpers.createNode('mention', { id: token.id, label: token.label }),
  renderMarkdown: (node) =>
    mentionMarkdown({ id: String(node.attrs?.id), label: String(node.attrs?.label) }),
});

/** `taskItem` names the box of a task without text, read as it is drawn. */
export function editorExtensions(taskItem: () => string): Extensions {
  return [
    Starter.configure({
      // Markdown has no underline.
      underline: false,
      link: { openOnClick: false, defaultProtocol: 'https' },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
      a11y: { checkboxLabel: (node) => node.textContent || taskItem() },
    }),
    TableKit.configure({ table: false }),
    // As Tiptap writes a table, without the empty lines it puts around it.
    Table.extend({
      renderMarkdown: (node, helpers) => renderTableToMarkdown(node, helpers).trim(),
    }),
    Image.configure({ inline: true }),
    Mention,
    Markdown,
  ];
}
