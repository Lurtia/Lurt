import type { Meta, StoryObj } from '@storybook/react-vite';
import { createContext, useContext, useState } from 'react';

import { Markdown, MarkdownLink, type MarkdownLinkProps } from './markdown';
import { remarkCollapsible, remarkIssueKeys } from './story-plugins';

const sample = `# Release notes

The **editor** keeps text as _Markdown_, ~~HTML~~, with \`code\`, [links](https://example.com) and a mention of [@Ada Lovelace](mention:ada).

## Lists

- One
- Two
  1. Nested
  2. Also nested

And a list of tasks:

- [x] Write it
- [ ] Ship it

> A quote,
> over two lines.

| Package | Size | Notes |
| :-- | --: | :-: |
| lurt | 12 kB | tree shaken |
| tailwind | 8 kB | optional |

\`\`\`ts
export const answer = 42; // of course
\`\`\`

---

<script>alert('raw HTML is shown as text')</script>
`;

const meta = {
  title: 'Typography/Markdown',
  component: Markdown,
  args: { children: sample },
  argTypes: {
    children: { control: 'text' },
    headingLevel: { control: 'inline-radio', options: [1, 2, 3, 4, 5, 6] },
    codeLineNumbers: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-160 max-w-full rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Markdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Tickable() {
  const [text, setText] = useState('- [x] Write it\n- [ ] Review it\n- [ ] Ship it');
  return <Markdown onTaskToggle={setText}>{text}</Markdown>;
}

export const Tasks: Story = { render: () => <Tickable /> };

export const Wide: Story = {
  args: {
    children: `| ${Array.from({ length: 12 }, (_, index) => `Column ${index + 1}`).join(' | ')} |
| ${'--- | '.repeat(12)}
| ${'a value | '.repeat(12)}

An-address-without-a-single-space-that-has-to-break-somewhere-or-the-page-would-scroll-sideways-on-a-phone.example.com`,
  },
};

/**
 * A link of the app's own, as with its router: an issue opens in place, and any
 * other link is drawn as usual. It is made outside of the story, so it stays the
 * same component between renders.
 */
const IssueRoute = createContext<(href: string) => void>(() => {});

function IssueLink({ node, ...props }: MarkdownLinkProps) {
  const go = useContext(IssueRoute);
  if (!props.href?.startsWith('/issues/')) return <MarkdownLink {...props} />;
  return (
    <MarkdownLink
      {...props}
      onClick={(event) => {
        event.preventDefault();
        go(props.href!);
      }}
    />
  );
}

const report = `This is fixed by LRT-12, see also [the docs](https://example.com) and \`LRT-1\`.

> [!details] Steps to reproduce LRT-7
> 1. Open the editor.
> 2. Type a key, such as LRT-7.
>
> \`\`\`bash
> pnpm test
> \`\`\`

And what follows the block.`;

function Plugins() {
  const [route, setRoute] = useState('/');
  return (
    <IssueRoute value={setRoute}>
      <Markdown remarkPlugins={[remarkCollapsible, remarkIssueKeys]} components={{ a: IssueLink }}>
        {report}
      </Markdown>
      <p data-testid="route" className="pt-3 text-body-sm text-text-muted">
        Route: {route}
      </p>
    </IssueRoute>
  );
}

/** Issue keys become links and a quote becomes a collapsible block, by plugins. */
export const WithPlugins: Story = { render: () => <Plugins /> };
