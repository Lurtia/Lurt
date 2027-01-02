import type { Meta, StoryObj } from '@storybook/react-vite';
import { Archive, MailCheck, Plus, RefreshCw, Rocket, Upload, UserPlus, X } from 'lucide-react';
import { useState } from 'react';

import { Presence } from '../../../lib/presence';
import { Button } from '../../forms/button';
import {
  EmptyState,
  type EmptyStateDensity,
  type EmptyStateTone,
  type EmptyStateVariant,
} from './empty-state';

const sizes: EmptyStateDensity[] = ['default', 'compact'];
const types: EmptyStateVariant[] = ['no-data', 'no-results', 'error'];
const tones: EmptyStateTone[] = ['neutral', 'success', 'warning', 'danger', 'info'];

const copy: Record<EmptyStateVariant, { title: string; description: string }> = {
  'no-data': {
    title: 'No projects yet',
    description: 'Create your first project to see it here.',
  },
  'no-results': {
    title: 'Nothing found',
    description: 'Try another word or clear the filters.',
  },
  error: {
    title: 'Something went wrong',
    description: 'We could not load this list. Try again.',
  },
};

const actions = {
  'no-data': { label: 'New project', icon: <Plus />, variant: 'primary' },
  'no-results': { label: 'Clear filters', icon: <X />, variant: 'secondary' },
  error: { label: 'Try again', icon: <RefreshCw />, variant: 'secondary' },
} as const;

function Action({ type, size }: { type: EmptyStateVariant; size: EmptyStateDensity }) {
  const { label, icon, variant } = actions[type];
  return (
    <Button size={size === 'compact' ? 'sm' : 'md'} variant={variant} leadingIcon={icon}>
      {label}
    </Button>
  );
}

const example = (type: EmptyStateVariant, size: EmptyStateDensity = 'default') => (
  <EmptyState
    density={size}
    variant={type}
    {...copy[type]}
    action={<Action type={type} size={size} />}
  />
);

const meta = {
  title: 'Feedback/Empty state',
  component: EmptyState,
  args: { density: 'default', variant: 'no-data', ...copy['no-data'] },
  argTypes: {
    density: { control: 'inline-radio', options: sizes },
    variant: { control: 'inline-radio', options: types },
    tone: { control: 'inline-radio', options: tones },
    iconColor: { control: 'color' },
    action: { control: false },
    icon: { control: false },
    children: { control: false },
    swapKey: { control: false },
    headingLevel: { control: 'inline-radio', options: [1, 2, 3, 4, 5, 6] },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-90">
      <EmptyState
        {...args}
        action={<Action type={args.variant ?? 'no-data'} size={args.density ?? 'default'} />}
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
          <EmptyState density="compact" tone={tone} title={tone} description="A preset tone." />
        </div>
      ))}
      <div className={card}>
        <EmptyState
          density="compact"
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
            <Button size="md" leadingIcon={<Upload />}>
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
    const [type, setType] = useState<EmptyStateVariant>('no-data');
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

/** Parts can come and go, and the text can change, without the rest moving abruptly. */
export const PartsChanging: Story = {
  render: function Render() {
    const [parts, setParts] = useState({
      icon: true,
      title: true,
      description: true,
      children: false,
      action: true,
    });
    const [long, setLong] = useState(false);
    const [other, setOther] = useState(false);
    const toggle = (part: keyof typeof parts) =>
      setParts((current) => ({ ...current, [part]: !current[part] }));
    return (
      <div className="flex w-full max-w-90 flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(parts) as (keyof typeof parts)[]).map((part) => (
            <Button key={part} size="sm" variant="secondary" onClick={() => toggle(part)}>
              {`Toggle ${part}`}
            </Button>
          ))}
          <Button size="sm" variant="secondary" onClick={() => setLong((value) => !value)}>
            Change text
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setOther((value) => !value)}>
            Replace parts
          </Button>
        </div>
        <div className={card}>
          <EmptyState
            icon={parts.icon ? other ? <Archive /> : undefined : null}
            title={parts.title && (long ? 'Nothing found for this search' : 'Nothing found')}
            description={
              parts.description &&
              // Elements among the words, as a search term in bold.
              (long ? (
                <>
                  Try another word, clear the filters or look in the <strong>archive</strong>, where
                  old projects are kept.
                </>
              ) : (
                <>
                  Try <strong>another word</strong>.
                </>
              ))
            }
            action={
              // Another `key`, so another button: a new label alone would not be.
              parts.action && (
                <Button key={other ? 'archive' : 'clear'} variant="secondary" size="md">
                  {other ? 'Search the archive' : 'Clear filters'}
                </Button>
              )
            }
          >
            {parts.children &&
              (other ? (
                <ul className="rounded-md bg-row px-3 py-2 text-body-sm">
                  <li>Archived: roadmap</li>
                  <li>Archived: budget</li>
                </ul>
              ) : (
                <div className="rounded-md bg-row px-3 py-2 text-body-sm">Recent: roadmap</div>
              ))}
          </EmptyState>
        </div>
        <p className="text-body-md text-text-muted">What follows.</p>
      </div>
    );
  },
};

/** Fades in by itself. Wrapped in `Presence`, its room opens and closes with it. */
export const Appearing: Story = {
  render: function Render() {
    const [shown, setShown] = useState(true);
    return (
      <div className="flex w-full max-w-90 flex-col items-center gap-3 [--collapse-gap:12px]">
        <Button variant="secondary" onClick={() => setShown((value) => !value)}>
          {shown ? 'Add a project' : 'Remove the project'}
        </Button>
        <Presence present={shown}>
          <EmptyState
            {...copy['no-data']}
            action={
              <Button size="md" leadingIcon={<Plus />} onClick={() => setShown(false)}>
                New project
              </Button>
            }
          />
        </Presence>
        <p className="text-body-md text-text-muted">What follows.</p>
      </div>
    );
  },
};

/** A retry that leads to another state: focus stays in the empty state. */
export const Retrying: Story = {
  render: function Render() {
    const [state, setState] = useState<'error' | 'loading' | 'no-data'>('error');
    const retry = () => {
      setState('loading');
      setTimeout(() => setState('no-data'), 600);
    };
    return (
      <div className="flex w-full max-w-90 flex-col items-center gap-3">
        <Button variant="secondary">Before</Button>
        <EmptyState
          role="status"
          variant={state === 'error' ? 'error' : 'no-data'}
          swapKey={state}
          title={
            state === 'error'
              ? copy.error.title
              : state === 'loading'
                ? 'Loading projects'
                : copy['no-data'].title
          }
          action={
            state === 'error' ? (
              <Button variant="secondary" size="md" leadingIcon={<RefreshCw />} onClick={retry}>
                Try again
              </Button>
            ) : state === 'no-data' ? (
              <Button size="md" leadingIcon={<Plus />} onClick={() => setState('error')}>
                New project
              </Button>
            ) : null
          }
        />
        <Button variant="secondary">After</Button>
      </div>
    );
  },
};

/** Words and lists longer than the room they have. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-full flex-col gap-4">
      {sizes.map((size) => (
        <div key={size} className={`${card} w-full max-w-90`}>
          <EmptyState
            density={size}
            variant="no-results"
            title="Nothing found for Donaudampfschifffahrtsgesellschaftskapitaensmuetze"
            description="Try another word, clear the filters, or ask somebody who knows where the projects of https://example.com/a-very-long-address-without-a-single-space-in-it are kept."
            action={
              <>
                <Button size={size === 'compact' ? 'sm' : 'md'} variant="secondary">
                  Clear filters
                </Button>
                <Button size={size === 'compact' ? 'sm' : 'md'}>Search everywhere</Button>
              </>
            }
          >
            <ul className="flex flex-col gap-0.5 text-body-sm">
              {Array.from({ length: 4 }, (_, index) => (
                <li key={index} className="rounded-md bg-row px-3 py-2">
                  {`Recent search number ${index + 1}: aVeryLongQueryWithoutAnySpacesAtAll`}
                </li>
              ))}
            </ul>
          </EmptyState>
        </div>
      ))}
    </div>
  ),
};

/** Nothing but the icon, only a title, or nothing at all. */
export const Sparse: Story = {
  render: () => (
    <div className="flex w-full max-w-90 flex-col gap-4">
      <div className={card}>
        <EmptyState />
      </div>
      <div className={card}>
        <EmptyState icon={null} title="Only a title" />
      </div>
      <div className={card}>
        <EmptyState icon={null} title="" description="" action={false} />
      </div>
    </div>
  ),
};
