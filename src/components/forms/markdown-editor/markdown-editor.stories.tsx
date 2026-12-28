import type { Meta, StoryObj } from '@storybook/react-vite';

import { Markdown } from '../../typography/markdown';
import { commands, createUpload, people, useSearch } from '../editor/story-data';
import { MarkdownEditor } from './markdown-editor';

const renderPreview = (value: string) => <Markdown>{value}</Markdown>;

const sample = `## Release notes

The **editor** keeps what you type as _Markdown_, and [@Ada Lovelace](mention:ada) can be mentioned.

- [x] Write it
- [ ] Ship it

\`\`\`bash
pnpm add @lurtia/lurt
\`\`\`
`;

const long = Array.from({ length: 40 }, (_, index) => `${index + 1}. A line of a long text`).join(
  '\n',
);

const meta = {
  title: 'Forms/MarkdownEditor',
  component: MarkdownEditor,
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
    toolbar: { control: 'boolean' },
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
} satisfies Meta<typeof MarkdownEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

const upload = createUpload();

export const Playground: Story = {
  render: (args) => (
    <div data-testid="field">
      <MarkdownEditor
        {...args}
        mentions={people}
        commands={commands}
        onUpload={upload}
        renderPreview={renderPreview}
      />
      <p data-testid="below" className="pt-2 text-body-sm text-text-muted">
        What follows the field.
      </p>
    </div>
  ),
};

export const Plain: Story = {
  args: { label: 'Comment', helper: undefined, minRows: 2 },
};

export const Filled: Story = {
  args: { defaultValue: sample },
  render: (args) => <MarkdownEditor {...args} mentions={people} renderPreview={renderPreview} />,
};

export const LongText: Story = {
  args: { defaultValue: long, maxRows: 8 },
  render: (args) => <MarkdownEditor {...args} renderPreview={renderPreview} />,
};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <MarkdownEditor label="Empty" placeholder="Describe the issue…" />
      <MarkdownEditor label="Filled" defaultValue="Some **text**." helper="A helper." />
      <MarkdownEditor label="Error" defaultValue="Too short" error="Say a little more." />
      <MarkdownEditor label="Read only" defaultValue="Cannot be changed." readOnly />
      <MarkdownEditor label="Disabled" defaultValue="Not now." disabled />
    </div>
  ),
};

function Searching() {
  const { mentions, loading, search } = useSearch();
  return (
    <MarkdownEditor
      label="Comment"
      helper="The people are searched as you type after @."
      mentions={mentions}
      mentionsLoading={loading}
      onMentionQueryChange={search}
      filterMentions={false}
    />
  );
}

export const MentionSearch: Story = { render: () => <Searching /> };
