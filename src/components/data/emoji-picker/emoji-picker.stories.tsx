import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays/popover/popover';
import { EmojiPicker, type EmojiPickerProps } from './emoji-picker';

const meta = {
  title: 'Data/EmojiPicker',
  component: EmojiPicker,
  render: function Picker(args: EmojiPickerProps) {
    const [picked, setPicked] = useState('');
    return (
      <div className="flex w-max max-w-full flex-col gap-3">
        <EmojiPicker {...args} onSelect={setPicked} />
        <p data-testid="picked" className="text-body-sm text-text-muted">
          Picked: {picked}
        </p>
      </div>
    );
  },
} satisfies Meta<typeof EmojiPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** The picker floating over the page, opened by a button. */
export const InPopover: Story = {
  render: function PickerInPopover() {
    const [open, setOpen] = useState(false);
    const [picked, setPicked] = useState('');
    return (
      <div className="flex min-h-96 flex-col items-start justify-end gap-3">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="secondary">Pick an emoji</Button>} />
          <PopoverContent arrow={false} aria-label="Pick an emoji" className="w-auto p-3">
            <EmojiPicker
              onSelect={(emoji) => {
                setPicked(emoji);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <p data-testid="picked" className="text-body-sm text-text-muted">
          Picked: {picked}
        </p>
      </div>
    );
  },
};

/** A set of its own, and other words. */
export const Custom: Story = {
  args: {
    emojis: [
      { emoji: '👍', name: 'tak' },
      { emoji: '👎', name: 'nie' },
      { emoji: '🎉', name: 'brawo' },
    ],
    labels: {
      search: 'Szukaj emoji',
      placeholder: 'Szukaj',
      grid: 'Emoji',
      emptyMessage: 'Nie ma takiego emoji',
      found: (count) => `Znaleziono: ${count}`,
    },
  },
};
