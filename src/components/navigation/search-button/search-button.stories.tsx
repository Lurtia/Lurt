import type { Meta, StoryObj } from '@storybook/react-vite';
import { Zap } from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '../../data/avatar';
import { Button } from '../../forms/button';
import { CommandPalette } from '../../overlays/command-palette';
import { FigmaMatrix } from '../story-matrix';
import { SearchButton } from './search-button';

const meta = {
  title: 'Navigation/SearchButton',
  component: SearchButton,
  args: { children: 'Search projects', shortcut: '⌘K', collapseBelow: 'sm', disabled: false },
  argTypes: {
    collapseBelow: { control: 'inline-radio', options: ['sm', 'md', 'lg', false] },
  },
} satisfies Meta<typeof SearchButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] button"],
      focusVisible: ["[data-matrix='focus'] button"],
    },
  },
  render: () => (
    <FigmaMatrix
      title="Search button"
      columns={['Default', 'Hover', 'Focus', 'Disabled']}
      rows={['with shortcut', 'plain']}
      columnWidth={220}
      render={(row, state) => (
        <SearchButton
          shortcut={row === 'with shortcut' ? '⌘K' : undefined}
          disabled={state === 'Disabled'}
          collapseBelow={false}
        />
      )}
    />
  ),
};

/** The "With search" header of the Navbar page; it collapses on a phone. */
export const Examples: Story = {
  render: () => (
    <header className="flex h-18 w-full max-w-228 items-center justify-between gap-4 bg-surface-raised px-6">
      <div className="flex shrink-0 items-center gap-2 text-body-lg-semibold">
        <span className="grid size-8 place-items-center rounded-md bg-accent text-on-accent">
          <Zap aria-hidden className="size-4.5" />
        </span>
        Lurt
      </div>
      <SearchButton shortcut="⌘K">Search projects</SearchButton>
      <div className="flex shrink-0 items-center gap-2">
        <Button size="sm">New</Button>
        <Avatar initials="AK" alt="Anna Kowalska" />
      </div>
    </header>
  ),
};

/** As the trigger of a CommandPalette, which listens for ⌘K or Ctrl+K. */
export const WithCommandPalette: Story = {
  render: (args) => (
    <div className="flex min-h-90 flex-col items-start">
      <CommandPalette
        commands={[
          { value: 'new', label: 'New project' },
          { value: 'open', label: 'Open a file' },
        ]}
        trigger={<SearchButton {...args} aria-keyshortcuts="Meta+K Control+K" />}
      />
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 flex-col gap-2">
      <SearchButton shortcut="Ctrl Shift K" collapseBelow={false}>
        Search every project, file and person of the workspace
      </SearchButton>
      <SearchButton collapseBelow={false}>
        Donaudampfschifffahrtsgesellschaftskapitänsmütze
      </SearchButton>
    </div>
  ),
};

function MotionDemo() {
  const [hint, setHint] = useState(true);

  return (
    <div className="flex w-full flex-col items-start gap-5 p-2">
      <SearchButton shortcut={hint ? '⌘K' : undefined}>Search projects</SearchButton>
      <Button size="sm" variant="outline" onClick={() => setHint(!hint)}>
        Toggle shortcut
      </Button>
    </div>
  );
}

/** Narrow the window to collapse it, and take its shortcut away. */
export const Motion: Story = { render: () => <MotionDemo /> };
