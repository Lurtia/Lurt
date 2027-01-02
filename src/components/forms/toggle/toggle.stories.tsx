import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  Folder,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Star,
  User,
} from 'lucide-react';
import { useState } from 'react';

import { pseudoStates, StateMatrix, type MatrixState } from '../../../stories/state-matrix';
import { Button } from '../button';
import { Toggle } from './toggle';
import { ToggleGroup } from './toggle-group';
import type { ToggleSize, ToggleVariant } from './toggle-variants';

const variants: ToggleVariant[] = ['ghost', 'outline'];
const sizes: ToggleSize[] = ['xs', 'sm', 'md', 'lg'];
const states: MatrixState[] = ['default', 'hover', 'pressed', 'focus', 'disabled'];
const rows = variants.flatMap((variant) =>
  sizes.flatMap((size) => [
    `${variant} · ${size} · off` as const,
    `${variant} · ${size} · on` as const,
  ]),
);

const meta = {
  title: 'Forms/Toggle',
  component: Toggle,
  args: { children: 'Favorite', variant: 'ghost', size: 'xs', disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    icon: { control: false },
  },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <Toggle {...args} icon={<Star />} />,
};

export const AllStates: Story = {
  parameters: pseudoStates,
  render: () => (
    <StateMatrix
      title="Toggle"
      rows={rows}
      states={states}
      render={(row, state) => {
        const [variant, size, pressed] = row.split(' · ') as [ToggleVariant, ToggleSize, string];
        return (
          <Toggle
            variant={variant}
            size={size}
            icon={<Star />}
            defaultPressed={pressed === 'on'}
            disabled={state === 'disabled'}
          >
            Favorite
          </Toggle>
        );
      }}
    />
  ),
};

const days = [
  ['Monday', 'M'],
  ['Tuesday', 'T'],
  ['Wednesday', 'W'],
  ['Thursday', 'T'],
  ['Friday', 'F'],
  ['Saturday', 'S'],
  ['Sunday', 'S'],
] as const;

export const Examples: Story = {
  render: () => (
    <div className="flex max-w-[720px] flex-col items-start gap-8">
      <div className="flex w-full flex-wrap items-center gap-2 rounded-[28px] bg-surface-raised py-2 ps-6 pe-2 shadow-soft-4">
        <h2 className="me-auto text-heading-h5">Projects</h2>
        <ToggleGroup aria-label="View" size="md" defaultValue={['board']}>
          <Toggle value="list" aria-label="List" icon={<List />} />
          <Toggle value="board" aria-label="Board" icon={<LayoutGrid />} />
          <Toggle value="calendar" aria-label="Calendar" icon={<Calendar />} />
        </ToggleGroup>
        <Toggle variant="outline" size="md" icon={<User />} defaultPressed>
          Only mine
        </Toggle>
        <Toggle variant="outline" size="md" icon={<Folder />}>
          Archived
        </Toggle>
        <Button size="md" leadingIcon={<Plus />}>
          New
        </Button>
      </div>

      <div className="flex max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
        <h2 className="text-heading-h4">Repeat every week</h2>
        <ToggleGroup
          aria-label="Days"
          variant="separate"
          size="lg"
          multiple
          defaultValue={['Monday', 'Wednesday', 'Friday']}
        >
          {days.map(([day, letter]) => (
            <Toggle key={day} value={day} aria-label={day}>
              {letter}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
        <Toggle size="sm" icon={<Bell />} defaultPressed>
          Follow
        </Toggle>
        <Toggle size="sm" icon={<Bookmark />}>
          Pin
        </Toggle>
        <Toggle size="sm" icon={<Heart />}>
          Like
        </Toggle>
      </div>
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-56 flex-col items-start gap-3 rounded-xl bg-surface p-4">
      <Toggle size="md" variant="outline" icon={<Star />} data-testid="long-label">
        Show only the projects that I have marked as a favorite
      </Toggle>
      <Toggle size="md" variant="outline" data-testid="long-word">
        Donaudampfschifffahrtsgesellschaft
      </Toggle>
      <Toggle size="md" variant="outline" aria-label="Favorite" icon={<Star />} />
    </div>
  ),
};

function MotionDemo() {
  const [count, setCount] = useState(8);
  const [ringing, setRinging] = useState(false);
  const [icon, setIcon] = useState(true);
  const [label, setLabel] = useState(true);

  return (
    <div className="flex flex-col items-start gap-6 rounded-xl bg-surface p-6">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setCount((now) => (now > 1000 ? 8 : now * 13))}>
          Change count
        </Button>
        <Button variant="outline" onClick={() => setRinging((now) => !now)}>
          Change icon
        </Button>
        <Button variant="outline" onClick={() => setIcon((now) => !now)}>
          Toggle icon
        </Button>
        <Button variant="outline" onClick={() => setLabel((now) => !now)}>
          Toggle label
        </Button>
      </div>
      <Toggle size="md" variant="outline" icon={<Heart />} data-testid="pressing">
        Like
      </Toggle>
      <Toggle size="md" variant="outline" icon={<Heart />} data-testid="counting">
        Likes {count}
      </Toggle>
      <Toggle
        size="md"
        variant="outline"
        aria-label={label ? undefined : 'Notifications'}
        icon={ringing ? <BellRing /> : <Bell />}
        data-testid="swapping"
      >
        {label ? 'Notify me' : null}
      </Toggle>
      <Toggle
        size="md"
        variant="outline"
        icon={icon ? <Star /> : undefined}
        data-testid="optional-icon"
      >
        Favorite
      </Toggle>
    </div>
  );
}

export const Motion: Story = { render: () => <MotionDemo /> };
