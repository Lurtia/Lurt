import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, ListFilter } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import type { OverlayPlacement } from '../types';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover';

const placements: OverlayPlacement[] = ['top', 'bottom', 'left', 'right'];

const meta = {
  title: 'Overlays/Popover',
  component: PopoverContent,
  args: {
    title: 'Popover title',
    description: 'Short help or a few controls.',
    placement: 'top',
    align: 'center',
    arrow: true,
  },
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    placement: { control: 'inline-radio', options: placements },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    arrow: { control: 'boolean' },
    container: { control: false },
  },
} satisfies Meta<typeof PopoverContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="flex justify-center p-40">
      <Popover>
        <PopoverTrigger render={<Button variant="secondary" size="md" />}>Open</PopoverTrigger>
        <PopoverContent {...args} />
      </Popover>
    </div>
  ),
};

/** The Figma matrix: each panel is held open. */
export const AllStates: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <section ref={setContainer} className="relative w-max rounded-xl bg-surface p-6">
        <h2 className="mb-5 text-body-lg-semibold">Popover</h2>
        <div className="grid grid-cols-4">
          {placements.map((placement) => (
            <div key={placement} className="flex w-65 flex-col">
              <span className="text-body-xs-semibold text-text-muted capitalize">{placement}</span>
              <div className="flex h-44 items-center justify-center">
                {container ? (
                  <Popover open>
                    <PopoverTrigger
                      nativeButton={false}
                      render={<span className={anchor[placement]} />}
                    />
                    <PopoverContent
                      placement={placement}
                      title="Popover title"
                      description="Short help or a few controls."
                      sideOffset={7}
                      container={container}
                      initialFocus={false}
                    />
                  </Popover>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  },
};

// Puts each anchor where the panel ends up centred in its cell.
const anchor: Record<OverlayPlacement, string> = {
  top: 'mt-24 h-px w-px',
  bottom: 'mb-24 h-px w-px',
  left: 'ml-57 h-px w-px',
  right: 'mr-57 h-px w-px',
};

// A stand-in: the switch belongs to the forms group.
function Toggle({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center justify-between gap-2 text-body-md">
      {label}
      <input type="checkbox" className="size-4 accent-accent" defaultChecked={defaultChecked} />
    </label>
  );
}

const initials = (
  <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-body-md-semibold text-accent">
    MK
  </span>
);

export const Examples: Story = {
  render: () => (
    <div className="flex h-90 w-max items-start gap-10 rounded-xl bg-surface p-6">
      <Popover>
        <PopoverTrigger
          render={<Button variant="secondary" size="md" leftIcon={<ListFilter />} />}
        >
          Filter
        </PopoverTrigger>
        <PopoverContent placement="bottom" align="start" arrow={false} title="Filter">
          <Toggle label="Show completed" defaultChecked />
          <Toggle label="Only mine" />
          <Toggle label="Include archived" />
          <div className="flex justify-end gap-2">
            <PopoverClose render={<Button variant="ghost" />}>Reset</PopoverClose>
            <PopoverClose render={<Button />}>Apply</PopoverClose>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger
          aria-label="Marek Kowal"
          className="cursor-pointer rounded-full outline-hidden motion-state focus-visible:shadow-focus-accent"
        >
          {initials}
        </PopoverTrigger>
        <PopoverContent placement="bottom" arrow={false} aria-label="Marek Kowal">
          <div className="flex items-center gap-3">
            {initials}
            <div className="flex flex-col gap-0.5">
              <span className="text-label-lg font-semibold">Marek Kowal</span>
              <span className="text-body-xs text-text-muted">Product designer</span>
            </div>
          </div>
          <p className="text-body-sm leading-[normal] text-text-muted">
            Works on the design system and the mobile app.
          </p>
          <div className="flex gap-2">
            <Button>Message</Button>
            <Button variant="secondary">View profile</Button>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger render={<Button size="md" />}>Share</PopoverTrigger>
        <PopoverContent
          placement="bottom"
          align="end"
          arrow={false}
          title="Share this project"
          className="w-80"
        >
          <input
            aria-label="Project link"
            readOnly
            value="lurt.dev/p/8f2k"
            className="h-10 rounded-full border border-line-input bg-transparent px-4 text-body-md outline-hidden motion-state focus:border-2 focus:border-accent"
          />
          <Button variant="secondary" size="md" leftIcon={<Copy />} className="self-start">
            Copy link
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  ),
};
