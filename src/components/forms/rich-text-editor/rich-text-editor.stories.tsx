import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { CodeBlock } from '../../data/code-block';
import { commands, createUpload, people } from '../editor/story-data';
import { RichTextEditor } from './rich-text-editor';

const sample = `## Release notes

The **editor** shows formatting as you type and keeps it as _Markdown_. [@Ada Lovelace](mention:ada) can be mentioned, and [links](https://example.com) work.

- [x] Write it
- [ ] Ship it

> Quoted words.

| Package | Size |
| --- | --- |
| lurt | small |

\`\`\`bash
pnpm add @lurtia/lurt
\`\`\`
`;

const long = Array.from({ length: 40 }, (_, index) => `${index + 1}. A line of a long text`).join(
  '\n',
);

const meta = {
  title: 'Forms/RichTextEditor',
  component: RichTextEditor,
  args: {
    label: 'Description',
    helper: 'Type / for commands and @ to mention.',
    placeholder: 'Describe the issue…',
  },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    toolbar: { control: 'inline-radio', options: [true, false, 'selection'] },
    minRows: { control: 'number' },
    maxRows: { control: 'number' },
    defaultValue: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-160 max-w-full rounded-xl bg-surface-raised p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RichTextEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const upload = createUpload();

export const Playground: Story = {
  render: (args) => (
    <div data-testid="field">
      <RichTextEditor {...args} mentions={people} commands={commands} onUpload={upload} />
      <p data-testid="below" className="pt-2 text-body-sm text-text-muted">
        What follows the field.
      </p>
    </div>
  ),
};

function WithSource(args: React.ComponentProps<typeof RichTextEditor>) {
  const [value, setValue] = useState(args.defaultValue ?? '');
  return (
    <div className="flex flex-col gap-4">
      <RichTextEditor {...args} mentions={people} value={value} onValueChange={setValue} />
      <CodeBlock title="Value" language="markdown" code={value} />
    </div>
  );
}

export const Filled: Story = {
  args: { defaultValue: sample },
  render: (args) => <WithSource {...args} />,
};

export const LongText: Story = {
  args: { defaultValue: long, maxRows: 8 },
};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <RichTextEditor label="Empty" placeholder="Describe the issue…" />
      <RichTextEditor label="Filled" defaultValue="Some **text**." helper="A helper." />
      <RichTextEditor label="Error" defaultValue="Too short" error="Say a little more." />
      <RichTextEditor label="Read only" defaultValue="Cannot be changed." readOnly />
      <RichTextEditor label="Disabled" defaultValue="Not now." disabled />
    </div>
  ),
};

/**
 * No row of buttons: they come to the selected text. Alt+F10 goes to them from
 * the keyboard, and Escape back.
 */
export const ToolbarOnSelection: Story = {
  args: {
    toolbar: 'selection',
    helper: 'Select some text to format it.',
    defaultValue: 'Select a few of these words.\n\nThen pick how they look.',
  },
};

/** A document that ends where no line of text follows: with a list or a table. */
export const EndsWithList: Story = {
  args: { defaultValue: '- [ ] Write it\n- [ ] Ship it' },
  render: (args) => <WithSource {...args} />,
};

export const EndsWithTable: Story = {
  args: { defaultValue: '| Package | Size |\n| --- | --- |\n| lurt | small |' },
  render: (args) => <WithSource {...args} />,
};
