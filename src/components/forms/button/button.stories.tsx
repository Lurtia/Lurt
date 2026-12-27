import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Plus } from 'lucide-react';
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
  args: { children: 'Button', variant: 'primary', size: 'sm' },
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
      <Button size="md" variant="outline" rightIcon={<ArrowRight />}>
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
