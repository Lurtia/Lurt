import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, Share2, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';

import { IconButton } from '../../forms/button';
import type { OverlayPlacement } from '../types';
import { Tooltip, TooltipProvider, type TooltipVariant } from './tooltip';

const variants: TooltipVariant[] = ['inverse', 'accent'];
const placements: OverlayPlacement[] = ['top', 'bottom', 'left', 'right'];

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  args: {
    label: 'Copy link',
    variant: 'inverse',
    placement: 'top',
    children: (
      <IconButton variant="secondary" size="md" aria-label="Copy link">
        <Copy />
      </IconButton>
    ),
  },
  argTypes: {
    label: { control: 'text' },
    variant: { control: 'inline-radio', options: variants },
    placement: { control: 'inline-radio', options: placements },
    children: { control: false },
    container: { control: false },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  decorators: [(Story) => <div className="flex justify-center p-24">{Story()}</div>],
};

/** The Figma matrix: each bubble is held open. */
export const AllStates: Story = {
  render: function Render() {
    // The bubbles stay inside the card, so they scroll and switch theme with it.
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <section ref={setContainer} className="relative w-max rounded-xl bg-surface p-6">
        <h2 className="mb-5 text-body-lg-semibold">Tooltip</h2>
        <div className="grid grid-cols-[100px_repeat(4,128px)] items-center gap-y-6">
          <span />
          {placements.map((placement) => (
            <span key={placement} className="text-body-xs-semibold text-text-muted capitalize">
              {placement}
            </span>
          ))}
          {variants.map((variant) => (
            <Fragment key={variant}>
              <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
              {placements.map((placement) => (
                <div key={placement} className="flex h-16 items-center justify-center">
                  {container ? (
                    <Tooltip
                      label="Tooltip"
                      variant={variant}
                      placement={placement}
                      container={container}
                      sideOffset={6}
                      open
                    >
                      <span className="size-1" />
                    </Tooltip>
                  ) : null}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </section>
    );
  },
};

/** Hover or focus the buttons; the second one opens at once. */
export const Examples: Story = {
  render: () => (
    <TooltipProvider>
      <div className="flex w-max gap-8 rounded-xl bg-surface p-6 pt-16">
        <Tooltip label="Copy link">
          <IconButton variant="secondary" size="md" aria-label="Copy link">
            <Copy />
          </IconButton>
        </Tooltip>
        <Tooltip label="Delete">
          <IconButton variant="secondary" size="md" aria-label="Delete">
            <Trash2 />
          </IconButton>
        </Tooltip>
        <Tooltip label="Share" variant="accent" placement="bottom">
          <IconButton variant="secondary" size="md" aria-label="Share">
            <Share2 />
          </IconButton>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
};
