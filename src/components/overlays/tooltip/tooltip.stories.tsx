import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, Link2, Share2, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';

import { Button, IconButton } from '../../forms/button';
import { Modal, ModalContent, ModalTrigger } from '../modal';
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

/**
 * A long sentence wraps, a word with no break is broken, and a side with no room
 * gives way to another one.
 */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-full justify-between gap-2 pt-40">
      <Tooltip label="Copies a public link that anyone in your organisation can open" placement="left">
        <Button variant="secondary">Sentence</Button>
      </Tooltip>
      <Tooltip label={'Pneumonoultramicroscopicsilicovolcanoconiosis'}>
        <Button variant="secondary">Word</Button>
      </Tooltip>
      <Tooltip
        label={
          <>
            Copies the <strong>whole</strong> link
          </>
        }
        placement="right"
      >
        <Button variant="secondary">Markup</Button>
      </Tooltip>
    </div>
  ),
};

/** No text, no bubble; a disabled tooltip leaves its trigger usable. */
export const Empty: Story = {
  render: () => (
    <div className="flex w-max gap-8 p-6 pt-16">
      <Tooltip label="">
        <Button variant="secondary">No text</Button>
      </Tooltip>
      <Tooltip label="Never shown" disabled>
        <Button variant="secondary">Disabled tooltip</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * Move between the two to see the group open at once. Pressing the link button
 * keeps its tooltip open and changes its text: the bubble eases to the new size.
 */
export const Motion: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    return (
      <TooltipProvider>
        <div className="flex justify-center gap-8 p-24">
          <Tooltip
            id="tooltip-copy-link"
            label={copied ? 'Link copied to the clipboard' : 'Copy link'}
            open={open}
            onOpenChange={(next, details) => {
              if (details.reason === 'trigger-press') {
                details.cancel();
                return;
              }
              setOpen(next);
              if (next) setCopied(false);
            }}
          >
            <IconButton
              variant="secondary"
              aria-label="Copy link"
              onClick={() => setCopied((value) => !value)}
            >
              <Link2 />
            </IconButton>
          </Tooltip>
          <Tooltip id="tooltip-delete" label="Delete this file">
            <IconButton variant="secondary" aria-label="Delete">
              <Trash2 />
            </IconButton>
          </Tooltip>
        </div>
      </TooltipProvider>
    );
  },
};

/**
 * Focus the button and scroll it out of the box: the bubble fades away instead of
 * floating over what is around it, and comes back with its trigger.
 */
export const InScrollArea: Story = {
  render: () => (
    <div className="p-6">
      <div data-testid="area" className="h-48 w-72 overflow-auto rounded-xl bg-surface">
        <div className="flex h-[480px] items-start justify-center pt-24">
          <Tooltip label="Copy link">
            <IconButton variant="secondary" aria-label="Copy link">
              <Copy />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    </div>
  ),
};

/** Escape closes the tooltip first and the dialog second. */
export const InDialog: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={<Button variant="secondary">Open dialog</Button>} />
      <ModalContent title="Share">
        <Tooltip label="Copy link">
          <IconButton variant="secondary" aria-label="Copy link">
            <Copy />
          </IconButton>
        </Tooltip>
      </ModalContent>
    </Modal>
  ),
};
