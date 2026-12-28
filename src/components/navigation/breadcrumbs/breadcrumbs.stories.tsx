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
  args: { 'aria-label': 'Breadcrumb' },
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

const paths = {
  Home: ['Home'],
  Settings: ['Home', 'Projects', 'Lurt', 'Settings'],
  Members: ['Home', 'Projects', 'Lurt', 'Settings', 'Members'],
  'Another project': ['Home', 'Projects', 'Atlas', 'Roadmap'],
  'Another workspace': ['Acme', 'Projects', 'Lurt'],
  'Above home': ['Workspaces', 'Home', 'Projects', 'Lurt'],
  Shortcut: ['Home', 'Lurt'],
  Nowhere: [],
} satisfies Record<string, string[]>;

/**
 * Move about to see crumbs fade in and out while the trail eases to its new
 * size. The current page has no `href`, so it is not a link.
 */
export const ChangingPath: Story = {
  render: function Render() {
    const [path, setPath] = useState<string[]>(['Home', 'Projects', 'Lurt']);
    // A crumb keeps its key while its label changes, as when a title arrives.
    const [renamed, setRenamed] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Breadcrumbs>
          {path.map((name, index) => {
            const current = index === path.length - 1;
            return (
              <Breadcrumb
                key={name}
                data-crumb={name}
                current={current}
                href={current ? undefined : `#${name}`}
                onClick={
                  current
                    ? undefined
                    : (event) => {
                        event.preventDefault();
                        setPath(path.slice(0, index + 1));
                      }
                }
                icon={name === 'Home' ? <House /> : undefined}
              >
                {renamed && name === 'Lurt' ? 'Lurt design system' : name}
              </Breadcrumb>
            );
          })}
        </Breadcrumbs>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="min-h-6 cursor-pointer text-label-sm text-accent"
            onClick={() => setRenamed((value) => !value)}
          >
            Rename Lurt
          </button>
          {Object.entries(paths).map(([name, next]) => (
            <button
              key={name}
              type="button"
              className="min-h-6 cursor-pointer text-label-sm text-accent"
              onClick={() => setPath(next)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    );
  },
};

/**
 * Crumbs that are buttons, for an app that navigates by state. The current one
 * has nothing to do, so it is text.
 */
export const Buttons: Story = {
  render: function Render() {
    const all = ['Home', 'Projects', 'Lurt'];
    const [depth, setDepth] = useState(all.length);
    return (
      <div className="flex flex-col items-start gap-4">
        <Breadcrumbs>
          {all.slice(0, depth).map((name, index) => (
            <Breadcrumb
              key={name}
              data-crumb={name}
              current={index === depth - 1}
              onClick={index === depth - 1 ? undefined : () => setDepth(index + 1)}
            >
              {name}
            </Breadcrumb>
          ))}
        </Breadcrumbs>
        <button
          type="button"
          className="min-h-6 cursor-pointer text-label-sm text-accent"
          onClick={() => setDepth(all.length)}
        >
          Deeper
        </button>
      </div>
    );
  },
};

/** A crumb may be there before its title and icon are. */
export const LateContent: Story = {
  render: function Render() {
    const [loaded, setLoaded] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Breadcrumbs>
          <Breadcrumb href="#">Home</Breadcrumb>
          <Breadcrumb
            href="#"
            data-crumb="project"
            aria-label={loaded ? undefined : 'Loading'}
            icon={loaded ? <House /> : undefined}
          >
            {loaded ? 'Atlas roadmap' : ''}
          </Breadcrumb>
          <Breadcrumb current>Settings</Breadcrumb>
        </Breadcrumbs>
        <button
          type="button"
          className="min-h-6 cursor-pointer text-label-sm text-accent"
          onClick={() => setLoaded((value) => !value)}
        >
          Load
        </button>
      </div>
    );
  },
};

/** A trail wraps where it does not fit, and a long name wraps inside its crumb. */
export const LongContent: Story = {
  render: () => (
    <Breadcrumbs>
      <Breadcrumb href="#" icon={<House />}>
        Home
      </Breadcrumb>
      <Breadcrumb href="#">Engineering and product design</Breadcrumb>
      <Breadcrumb href="#">
        Quarterly planning for the second half of the year, including everything we moved over from
        the first
      </Breadcrumb>
      <Breadcrumb href="#">Donaudampfschifffahrtsgesellschaftskapitänskajütenschlüsselbund</Breadcrumb>
      <Breadcrumb current>Settings</Breadcrumb>
    </Breadcrumbs>
  ),
};

/** No crumbs draw nothing; one crumb has no separator. */
export const FewCrumbs: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Breadcrumbs aria-label="Empty trail" />
      <Breadcrumbs aria-label="One crumb">
        <Breadcrumb current>Home</Breadcrumb>
      </Breadcrumbs>
      <Breadcrumbs aria-label="Icon only">
        <Breadcrumb href="#" icon={<House />} aria-label="Home" />
        <Breadcrumb current>Settings</Breadcrumb>
      </Breadcrumbs>
    </div>
  ),
};
