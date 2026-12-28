import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { EditableTitle, type EditableTitleProps } from './editable-title';

const meta = {
  title: 'Forms/EditableTitle',
  component: EditableTitle,
  args: { defaultValue: 'Release notes', level: 'h1', disabled: false, readOnly: false },
  argTypes: {
    level: { control: 'select', options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'display-sm'] },
  },
  render: (args: EditableTitleProps) => (
    <div className="w-96 max-w-full">
      <EditableTitle {...args} />
      <p data-testid="below" className="mt-3 px-4 text-body-sm text-text-muted">
        Press the title to change it.
      </p>
    </div>
  ),
} satisfies Meta<typeof EditableTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Controlled: Story = {
  render: function ControlledTitle(args) {
    const [title, setTitle] = useState('Release notes');
    return (
      <div className="w-96 max-w-full">
        <EditableTitle {...args} value={title} onValueChange={setTitle} />
        <p data-testid="saved" className="mt-3 px-4 text-body-sm text-text-muted">
          Saved: {title}
        </p>
      </div>
    );
  },
};

/** With nothing to show yet. */
export const Empty: Story = {
  args: { defaultValue: '', placeholder: 'Untitled' },
};

/** A title that cannot be changed reads like one that can, without the hover. */
export const States: Story = {
  render: () => (
    <div className="flex w-96 max-w-full flex-col gap-3">
      <EditableTitle level="h4" defaultValue="Release notes" aria-label="Editable title" />
      <EditableTitle
        level="h4"
        readOnly
        defaultValue="Release notes"
        aria-label="Read-only title"
      />
      <EditableTitle level="h4" disabled defaultValue="Release notes" aria-label="Disabled title" />
    </div>
  ),
};
