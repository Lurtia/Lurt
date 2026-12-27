import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { EmptyState, type EmptyStateSize, type EmptyStateType } from './empty-state';

const sizes: EmptyStateSize[] = ['default', 'compact'];
const types: EmptyStateType[] = ['no-data', 'no-results', 'error'];

const copy: Record<EmptyStateType, { title: string; description: string }> = {
  'no-data': {
    title: 'No projects yet',
    description: 'Create your first project to see it here.',
  },
  'no-results': { title: 'Nothing found', description: 'Try another word or clear the filters.' },
  error: { title: 'Something went wrong', description: 'We could not load this list. Try again.' },
};

const actions = {
  'no-data': { label: 'New project', icon: <Plus />, variant: 'primary' },
  'no-results': { label: 'Clear filters', icon: <X />, variant: 'secondary' },
  error: { label: 'Try again', icon: <RefreshCw />, variant: 'secondary' },
} as const;

function Action({ type, size }: { type: EmptyStateType; size: EmptyStateSize }) {
  const { label, icon, variant } = actions[type];
  return (
    <Button size={size === 'compact' ? 'sm' : 'md'} variant={variant} leftIcon={icon}>
      {label}
    </Button>
  );
}

const example = (type: EmptyStateType, size: EmptyStateSize = 'default') => (
  <EmptyState
    size={size}
    type={type}
    {...copy[type]}
    action={<Action type={type} size={size} />}
  />
);

const meta = {
  title: 'Feedback/Empty state',
  component: EmptyState,
  args: { size: 'default', type: 'no-data', ...copy['no-data'] },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    type: { control: 'inline-radio', options: types },
    action: { control: false },
    icon: { control: false },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-90">
      <EmptyState
        {...args}
        action={<Action type={args.type ?? 'no-data'} size={args.size ?? 'default'} />}
      />
    </div>
  ),
};

export const Variants: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[repeat(3,360px)] items-start justify-items-center gap-8 rounded-xl bg-surface p-6">
      {sizes.flatMap((size) =>
        types.map((type) => (
          <div key={`${size}-${type}`} className={size === 'compact' ? 'w-70' : 'w-90'}>
            {example(type, size)}
          </div>
        )),
      )}
    </div>
  ),
};

const card = 'rounded-xl bg-surface-raised shadow-soft-4';

export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-6 rounded-xl bg-surface p-6">
      <div className={`${card} flex w-100 flex-col gap-3 p-5`}>
        <div className="text-body-lg-semibold leading-[19px]">Projects</div>
        {example('no-data')}
      </div>
      <div className={`${card} flex w-100 flex-col gap-3 p-5`}>
        <div className="text-body-lg-semibold leading-[19px]">Search</div>
        {example('no-results')}
      </div>
      <div className={`${card} w-70`}>{example('error', 'compact')}</div>
    </div>
  ),
};

/** A change of type cross-fades. */
export const Changing: Story = {
  render: function Render() {
    const [type, setType] = useState<EmptyStateType>('no-data');
    return (
      <div className="flex w-90 flex-col items-center gap-4">
        <div className="flex gap-2">
          {types.map((next) => (
            <Button key={next} variant="secondary" onClick={() => setType(next)}>
              {next}
            </Button>
          ))}
        </div>
        {example(type)}
      </div>
    );
  },
};
