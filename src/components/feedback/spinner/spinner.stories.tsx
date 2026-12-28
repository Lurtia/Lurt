import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment, useState } from 'react';

import { Presence } from '../../../lib/presence';
import { Button } from '../../forms/button';
import { Spinner, type SpinnerSize, type SpinnerTone } from './spinner';

const tones: SpinnerTone[] = ['accent', 'neutral'];
const sizes: SpinnerSize[] = ['sm', 'md', 'lg', 'xl'];

const meta = {
  title: 'Feedback/Spinner',
  component: Spinner,
  args: { tone: 'accent', size: 'md', label: 'Loading' },
  argTypes: {
    tone: { control: 'inline-radio', options: tones },
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[100px_repeat(4,80px)] items-center gap-6 rounded-xl bg-surface p-6">
      <span />
      {sizes.map((size) => (
        <span key={size} className="text-body-xs-semibold text-text-muted uppercase">
          {size}
        </span>
      ))}
      {tones.map((tone) => (
        <Fragment key={tone}>
          <span className="text-body-2xs text-text-muted capitalize">{tone}</span>
          {sizes.map((size) => (
            <Spinner key={size} tone={tone} size={size} />
          ))}
        </Fragment>
      ))}
    </div>
  ),
};

const card = 'flex flex-col rounded-xl bg-surface-raised shadow-soft-4';

/**
 * Where text already says what is happening, the spinner has no label and the
 * text is the status. To have it announced, the `role="status"` has to be on the
 * page before the text arrives.
 */
export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-6 rounded-xl bg-surface p-6">
      <div role="status" className={`${card} w-70 items-center gap-4 p-8`}>
        <Spinner size="xl" label={null} />
        <span className="text-body-md-medium">Loading your projects</span>
      </div>
      <div role="status" className={`${card} w-70 gap-3 p-6`}>
        {['Saving changes…', 'Syncing calendar…'].map((line) => (
          <div key={line} className="flex items-center gap-2.5 text-body-md text-text-muted">
            <Spinner tone="neutral" label={null} />
            {line}
          </div>
        ))}
      </div>
      <div className={`${card} w-60 p-6`}>
        <div className="flex h-10 items-center justify-center gap-2 rounded-full bg-accent text-body-md-medium text-on-accent">
          <Spinner className="text-on-accent" label={null} />
          Publishing
        </div>
      </div>
    </div>
  ),
};

/** It fades in by itself, and out inside `Presence`. */
export const Toggling: Story = {
  render: function Render() {
    const [busy, setBusy] = useState(false);
    return (
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="md" onClick={() => setBusy((value) => !value)}>
          Toggle
        </Button>
        <Presence present={busy}>
          <Spinner size="md" />
        </Presence>
      </div>
    );
  },
};

/**
 * With something after it in a row, the spinner goes in a box with
 * `motion-collapse-x`, so its space and the gap ease along with the fade.
 */
export const InARow: Story = {
  render: function Render() {
    const [busy, setBusy] = useState(false);
    return (
      <div className="flex items-center gap-2.5 text-body-md text-text-muted">
        <Button variant="secondary" size="md" onClick={() => setBusy((value) => !value)}>
          Save
        </Button>
        <Presence present={busy}>
          <span className="motion-collapse-x flex size-4 shrink-0 [--collapse-gap:0.625rem]">
            <Spinner tone="neutral" />
          </span>
        </Presence>
        <span data-testid="after">Changes are kept for 30 days</span>
      </div>
    );
  },
};

/** A new tone or size eases over. */
export const Changing: Story = {
  render: function Render() {
    const [changed, setChanged] = useState(false);
    return (
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="md" onClick={() => setChanged((value) => !value)}>
          Change
        </Button>
        <Spinner size={changed ? 'xl' : 'sm'} tone={changed ? 'neutral' : 'accent'} />
      </div>
    );
  },
};

export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-80 flex-col gap-4">
      <div role="status" className="flex items-center gap-2.5 text-body-md text-text-muted">
        <Spinner tone="neutral" label={null} />
        <span className="min-w-0 wrap-anywhere">
          Synchronising the calendars of everyone in the workspace, which can take a few minutes
          when there are a great many of them: Donaudampfschifffahrtsgesellschaftskapitänsmütze
        </span>
      </div>
      <Spinner label="A label far too long to show, which only a screen reader ever hears, and hears in full" />
    </div>
  ),
};
