import type { Meta, StoryObj } from '@storybook/react-vite';
import { MailCheck, Plus, RefreshCw, Rocket, Upload, UserPlus, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import {
  EmptyState,
  type EmptyStateSize,
  type EmptyStateTone,
  type EmptyStateType,
} from './empty-state';

const sizes: EmptyStateSize[] = ['default', 'compact'];
const types: EmptyStateType[] = ['no-data', 'no-results', 'error'];
const tones: EmptyStateTone[] = ['neutral', 'success', 'warning', 'danger', 'info'];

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
    tone: { control: 'inline-radio', options: tones },
    iconColor: { control: 'color' },
    action: { control: false },
    icon: { control: false },
    children: { control: false },
    swapKey: { control: false },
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

/** Every tone, and any colour of your own. */
export const Tones: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[repeat(3,280px)] items-start gap-6 rounded-xl bg-surface p-6">
      {tones.map((tone) => (
        <div key={tone} className={card}>
          <EmptyState size="compact" tone={tone} title={tone} description="A preset tone." />
        </div>
      ))}
      <div className={card}>
        <EmptyState
          size="compact"
          iconColor="var(--lurt-avatar-violet-fg)"
          icon={<Rocket />}
          title="Own colour"
          description="Any CSS colour."
        />
      </div>
    </div>
  ),
};

/** `children` takes anything; `icon={null}` leaves the whole block to you. */
export const CustomContent: Story = {
  render: () => (
    <div className="flex w-max items-start gap-6 rounded-xl bg-surface p-6">
      <div className={`${card} w-90`}>
        <EmptyState
          tone="info"
          icon={<Upload />}
          title="No files yet"
          description="These formats work."
          action={
            <Button size="md" leftIcon={<Upload />}>
              Upload
            </Button>
          }
        >
          <ul className="flex justify-center gap-2">
            {['PDF', 'PNG', 'CSV'].map((format) => (
              <li key={format} className="rounded-full bg-row px-3 py-1 text-body-xs">
                {format}
              </li>
            ))}
          </ul>
        </EmptyState>
      </div>
      <div className={`${card} w-90`}>
        <EmptyState icon={null}>
          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-0.5">
              {['bg-avatar-blue-bg', 'bg-avatar-pink-bg', 'bg-avatar-green-bg'].map((colour) => (
                <span key={colour} className={`${colour} size-12 rounded-lg`} />
              ))}
            </div>
            <p className="text-body-md text-text-muted">A drawing of your own, and nothing else.</p>
          </div>
        </EmptyState>
      </div>
    </div>
  ),
};

/** States of your own cross-fade by `swapKey`, and the height follows. */
export const ChangingCustom: Story = {
  render: function Render() {
    const [sent, setSent] = useState(false);
    return (
      <div className="w-90 rounded-xl bg-surface p-3">
        <div className={card}>
          <EmptyState
            swapKey={sent ? 'sent' : 'invite'}
            tone={sent ? 'success' : 'neutral'}
            icon={sent ? <MailCheck /> : <UserPlus />}
            title={sent ? 'Invites sent' : 'Invite your team'}
            description={sent ? undefined : 'Projects are better shared.'}
            action={
              <Button variant="secondary" size="md" onClick={() => setSent((value) => !value)}>
                {sent ? 'Back' : 'Send invites'}
              </Button>
            }
          >
            {sent ? null : (
              <ul className="flex flex-col gap-0.5 text-body-sm">
                {['ada@lurt.dev', 'grace@lurt.dev'].map((address) => (
                  <li key={address} className="rounded-md bg-row px-3 py-2">
                    {address}
                  </li>
                ))}
              </ul>
            )}
          </EmptyState>
        </div>
      </div>
    );
  },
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
