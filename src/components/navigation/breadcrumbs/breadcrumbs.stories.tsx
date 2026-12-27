import type { Meta, StoryObj } from '@storybook/react-vite';
import { House } from 'lucide-react';
import { useState } from 'react';

import { FigmaMatrix } from '../story-matrix';
import { Breadcrumb, Breadcrumbs } from './breadcrumbs';

const meta = { title: 'Navigation/Breadcrumbs', component: Breadcrumbs } satisfies Meta<
  typeof Breadcrumbs
>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <Breadcrumbs {...args}>
      <Breadcrumb key="home" href="#" icon={<House />}>
        Home
      </Breadcrumb>
      <Breadcrumb key="team" href="#">
        Team
      </Breadcrumb>
      <Breadcrumb key="members" current>
        Members
      </Breadcrumb>
    </Breadcrumbs>
  ),
};

export const AllStates: Story = {
  parameters: { pseudo: { hover: ["[data-matrix='hover'] a"] } },
  render: () => (
    <FigmaMatrix
      title="Crumb"
      columns={['Default', 'Hover', 'Current']}
      rows={['crumb', 'with icon']}
      render={(row, state) => (
        <Breadcrumbs aria-label={`${row} ${state}`}>
          <Breadcrumb
            href="#"
            current={state === 'Current'}
            icon={row === 'with icon' ? <House /> : undefined}
          >
            Page
          </Breadcrumb>
        </Breadcrumbs>
      )}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max flex-col gap-5 rounded-xl bg-surface p-6">
      <Breadcrumbs>
        <Breadcrumb href="#" icon={<House />}>
          Home
        </Breadcrumb>
        <Breadcrumb href="#">Projects</Breadcrumb>
        <Breadcrumb href="#">Lurt</Breadcrumb>
        <Breadcrumb current>Settings</Breadcrumb>
      </Breadcrumbs>
      <Breadcrumbs aria-label="Team breadcrumb">
        <Breadcrumb href="#" icon={<House />}>
          Home
        </Breadcrumb>
        <Breadcrumb href="#">Team</Breadcrumb>
        <Breadcrumb current>Members</Breadcrumb>
      </Breadcrumbs>
    </div>
  ),
};

/** Go up and down a path to see crumbs grow in and shrink away. */
export const ChangingPath: Story = {
  render: function Render() {
    const path = ['Home', 'Projects', 'Lurt', 'Settings', 'Members'];
    const [depth, setDepth] = useState(3);
    return (
      <div className="flex flex-col items-start gap-4">
        <Breadcrumbs>
          {path.slice(0, depth).map((name, index) => (
            <Breadcrumb
              key={name}
              current={index === depth - 1}
              onClick={() => setDepth(index + 1)}
              icon={index === 0 ? <House /> : undefined}
            >
              {name}
            </Breadcrumb>
          ))}
        </Breadcrumbs>
        <button
          type="button"
          className="cursor-pointer text-label-sm text-accent"
          onClick={() => setDepth((value) => Math.min(path.length, value + 1))}
        >
          Go deeper
        </button>
      </div>
    );
  },
};
