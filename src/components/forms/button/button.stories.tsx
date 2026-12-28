import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { useState } from 'react';

import { pseudoStates, StateMatrix, type MatrixState } from '../../../stories/state-matrix';
import { Button } from './button';
import type { ButtonSize, ButtonVariant } from './button-styles';
import { IconButton } from './icon-button';

const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'soft', 'danger'];
const sizes: ButtonSize[] = ['sm', 'md', 'lg'];
const states: MatrixState[] = ['default', 'hover', 'pressed', 'focus', 'disabled', 'loading'];
const rows = variants.flatMap((variant) => sizes.map((size) => `${variant} · ${size}` as const));

const meta = {
  title: 'Forms/Button',
  component: Button,
  args: { children: 'Button', variant: 'primary', size: 'sm', loading: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    leftIcon: { control: false },
    rightIcon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: pseudoStates,
  render: () => (
    <StateMatrix
      title="Button"
      rows={rows}
      states={states}
      render={(row, state) => {
        const [variant, size] = row.split(' · ') as [ButtonVariant, ButtonSize];
        return (
          <Button
            variant={variant}
            size={size}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          >
            Button
          </Button>
        );
      }}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface p-6">
      <Button size="md">Save changes</Button>
      <Button size="md" variant="secondary">
        Cancel
      </Button>
      <Button size="md" leftIcon={<Plus />}>
        New project
      </Button>
      <Button size="md" variant="outline" rightIcon={<ArrowRight className="rtl:rotate-180" />}>
        Continue
      </Button>
      <Button size="md" variant="danger">
        Delete
      </Button>
      <IconButton aria-label="Add">
        <Plus />
      </IconButton>
      <IconButton aria-label="Add" variant="secondary">
        <Plus />
      </IconButton>
      <IconButton aria-label="Add" variant="ghost">
        <Plus />
      </IconButton>
    </div>
  ),
};

/** Click to see the spinner slide in, or cross-fade with the icon. */
export const Loading: Story = {
  render: function Render() {
    const [loading, setLoading] = useState(false);
    const toggle = () => {
      setLoading(true);
      setTimeout(() => setLoading(false), 2000);
    };
    return (
      <div className="flex items-center gap-2">
        <Button size="md" loading={loading} onClick={toggle}>
          Save changes
        </Button>
        <Button
          size="md"
          variant="secondary"
          leftIcon={<Plus />}
          loading={loading}
          onClick={toggle}
        >
          New project
        </Button>
        <IconButton size="md" aria-label="Add" variant="soft" loading={loading} onClick={toggle}>
          <Plus />
        </IconButton>
      </div>
    );
  },
};

/** Toggle the states from outside, also halfway through a transition. */
export const Motion: Story = {
  render: function Render() {
    const [loading, setLoading] = useState(false);
    const [icons, setIcons] = useState(false);
    const [done, setDone] = useState(false);
    return (
      <div className="flex flex-col items-start gap-6 rounded-xl bg-surface p-6">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLoading((value) => !value)}>
            Toggle loading
          </Button>
          <Button variant="outline" onClick={() => setIcons((value) => !value)}>
            Toggle icons
          </Button>
          <Button variant="outline" onClick={() => setDone((value) => !value)}>
            Swap icon
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button data-testid="plain" size="md" loading={loading}>
            Save changes
          </Button>
          <Button
            data-testid="with-icon"
            size="md"
            variant="secondary"
            leftIcon={done ? <Check /> : <Plus />}
            loading={loading}
          >
            New project
          </Button>
          <Button
            data-testid="optional-icons"
            size="md"
            variant="outline"
            leftIcon={icons ? <Plus /> : null}
            rightIcon={icons ? <ArrowRight className="rtl:rotate-180" /> : null}
          >
            Continue
          </Button>
          <IconButton
            data-testid="icon-only"
            size="md"
            aria-label="Add"
            variant="soft"
            loading={loading}
          >
            {done ? <Check /> : <Plus />}
          </IconButton>
        </div>
      </div>
    );
  },
};

/** A label longer than its container wraps inside the button. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-full max-w-72 flex-col items-start gap-2 rounded-xl bg-surface p-4">
      <Button size="sm">Save the changes and notify everyone who follows this project</Button>
      <Button size="md" variant="secondary" leftIcon={<Plus />}>
        Create a new project from the current template
      </Button>
      <Button size="lg" variant="outline" rightIcon={<ArrowRight className="rtl:rotate-180" />}>
        Benachrichtigungseinstellungenverwaltungsübersicht
      </Button>
      <Button size="md" variant="soft" loading>
        Publishing the release notes to every subscriber
      </Button>
    </div>
  ),
};

function OfflineActions() {
  const [offline, setOffline] = useState(true);
  const reason = offline ? 'Needs a connection' : undefined;
  return (
    <div className="flex min-h-40 flex-wrap items-center justify-center gap-3 rounded-xl bg-surface p-6">
      <Button variant="ghost" onClick={() => setOffline(!offline)}>
        {offline ? 'Go online' : 'Go offline'}
      </Button>
      <Button size="md" unavailable={reason}>
        Save changes
      </Button>
      <Button size="md" variant="secondary" unavailable={reason}>
        Invite
      </Button>
      <IconButton size="md" variant="outline" aria-label="Add file" unavailable={reason}>
        <Plus />
      </IconButton>
    </div>
  );
}

/** Buttons that say why they cannot be used, and keep their place in the Tab order. */
export const Unavailable: Story = { render: () => <OfflineActions /> };
