import type { Meta, StoryObj } from '@storybook/react-vite';
import { Paperclip, Send } from 'lucide-react';
import { useRef, useState } from 'react';

import { Markdown } from '../../typography/markdown';
import { Button } from '../button/button';
import { IconButton } from '../button/icon-button';
import { commands, createTriggers, createUpload, people, useSearch } from '../editor/story-data';
import { MarkdownEditor, type MarkdownEditorActions } from './markdown-editor';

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

const triggers = createTriggers();

/** Lists of the app's own: `#` asks a server, `:` matches an array. */
export const Triggers: Story = {
  args: { label: 'Comment', helper: 'Type # for an issue and : with a letter for an emoji.' },
  render: (args) => <MarkdownEditor {...args} mentions={people} triggers={triggers} />,
};

function OutsideAttach() {
  const actions = useRef<MarkdownEditorActions>(null);
  return (
    <div className="flex flex-col gap-3">
      <MarkdownEditor label="Comment" actionsRef={actions} onUpload={upload} toolbar={false} />
      <Button
        variant="secondary"
        leadingIcon={<Paperclip />}
        className="self-start"
        onClick={() => actions.current?.openFilePicker()}
      >
        Attach file
      </Button>
    </div>
  );
}

export const AttachFromOutside: Story = { render: () => <OutsideAttach /> };

function OutsideDrop() {
  const actions = useRef<MarkdownEditorActions>(null);
  return (
    <div className="flex flex-col gap-3">
      <div
        data-testid="drop-zone"
        className="rounded-lg border-2 border-dashed border-line-input p-6 text-center text-body-sm text-text-muted"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          actions.current?.addFiles(event.dataTransfer.files);
        }}
      >
        Drop files here, anywhere in your own layout
      </div>
      <MarkdownEditor
        label="Comment"
        defaultValue="The logs are below."
        actionsRef={actions}
        onUpload={upload}
      />
    </div>
  );
}

/** Files that come another way go to `actionsRef.addFiles`. */
export const DropElsewhere: Story = { render: () => <OutsideDrop /> };

function Composer() {
  const actions = useRef<MarkdownEditorActions>(null);
  const [value, setValue] = useState('');
  const [sent, setSent] = useState('');
  const send = () => {
    setSent(value);
    setValue('');
  };
  return (
    <div className="flex flex-col gap-3">
      <MarkdownEditor
        label="Comment"
        placeholder="Write a comment…"
        value={value}
        onValueChange={setValue}
        onSubmit={send}
        toolbar={false}
        actionsRef={actions}
        onUpload={upload}
        renderPreview={renderPreview}
        actions={
          <>
            <IconButton
              variant="ghost"
              size="sm"
              aria-label="Attach"
              className="me-auto"
              onClick={() => actions.current?.openFilePicker()}
            >
              <Paperclip />
            </IconButton>
            <Button size="sm" leadingIcon={<Send />} disabled={!value.trim()} onClick={send}>
              Send
            </Button>
          </>
        }
      />
      <p data-testid="sent" className="text-body-sm text-text-muted">
        {sent ? `Sent: ${sent}` : 'Nothing sent yet.'}
      </p>
    </div>
  );
}

/** Buttons of the app's own inside the field. */
export const Actions: Story = { render: () => <Composer /> };

function Reply() {
  const [value, setValue] = useState('');
  return (
    <MarkdownEditor
      label="Reply"
      placeholder="Write a reply…"
      minRows={2}
      toolbar={false}
      value={value}
      onValueChange={setValue}
      actions={
        value.trim() ? (
          <Button size="sm" leadingIcon={<Send />} onClick={() => setValue('')}>
            Send
          </Button>
        ) : null
      }
    />
  );
}

/** A row that is there only once something is written: it makes room as it comes. */
export const ActionsWhileWriting: Story = { render: () => <Reply /> };

/**
 * No row of buttons: they come to the selected text. Alt+F10 goes to them from
 * the keyboard, and Escape back.
 */
export const ToolbarOnSelection: Story = {
  args: {
    toolbar: 'selection',
    label: 'Description',
    helper: 'Select some text to format it.',
    defaultValue: 'Select a few of these words.\n\nThen pick how they look.',
  },
};
