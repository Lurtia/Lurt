// Plugins for the stories and tests of Markdown, as an app could write them.
// Not part of the library.

type Node = {
  type: string;
  value?: string;
  url?: string;
  data?: { hName?: string };
  children?: Node[];
};

const issueKey = /\b([A-Z]{2,}-\d+)\b/;

/** Turns `LRT-12` in the text into a link to `/issues/LRT-12`. */
export function remarkIssueKeys() {
  return (tree: unknown) => {
    const visit = (node: Node) => {
      // A link holds no other link, and code is left as it was written.
      if (node.type === 'link' || node.type === 'linkReference' || !node.children) return;
      node.children = node.children.flatMap((child) => {
        if (child.type !== 'text') {
          visit(child);
          return [child];
        }
        // With one group, every second part is a key.
        return (child.value ?? '')
          .split(new RegExp(issueKey, 'g'))
          .map((value, index): Node =>
            index % 2
              ? { type: 'link', url: `/issues/${value}`, children: [{ type: 'text', value }] }
              : { type: 'text', value },
          )
          .filter((part) => part.type !== 'text' || part.value !== '');
      });
    };
    visit(tree as Node);
  };
}

const marker = /^\[!details\][ \t]*([^\n]*)\n?/;

/** A quote whose first line is `[!details] Title` is a collapsible block. */
export function remarkCollapsible() {
  return (tree: unknown) => {
    const visit = (node: Node) => {
      node.children?.forEach(visit);
      const paragraph = node.children?.[0];
      const text = paragraph?.children?.[0];
      if (node.type !== 'blockquote' || text?.type !== 'text') return;
      const found = marker.exec(text.value ?? '');
      if (!found) return;
      text.value = text.value!.slice(found[0].length);
      const rest = text.value ? node.children! : node.children!.slice(1);
      node.data = { hName: 'details' };
      node.children = [
        {
          type: 'paragraph',
          data: { hName: 'summary' },
          children: [{ type: 'text', value: found[1] || 'Details' }],
        },
        ...rest,
      ];
    };
    visit(tree as Node);
  };
}
