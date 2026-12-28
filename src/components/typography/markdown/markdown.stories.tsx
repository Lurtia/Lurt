import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Markdown } from './markdown';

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
