import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bell, Check, Folder, House, Plus, User } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '../../forms/button';
import { FigmaMatrix } from '../story-matrix';
import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  type BottomNavigationProps,
  type BottomNavigationVariant,
} from './bottom-navigation';

const meta = {
  title: 'Navigation/BottomNavigation',
  component: BottomNavigation,
  args: { variant: 'tiles', shape: 'rounded', defaultValue: 'Home' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['tiles', 'dock', 'line'] },
    shape: { control: 'inline-radio', options: ['rounded', 'full'] },
    action: { control: false },
  },
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

const destinations = [
  { name: 'Home', icon: <House /> },
  { name: 'Projects', icon: <Folder /> },
  { name: 'Alerts', icon: <Bell /> },
  { name: 'Profile', icon: <User /> },
];

const Bar = ({ count = 4, ...props }: BottomNavigationProps & { count?: number }) => (
  <BottomNavigation {...props}>
    {destinations.slice(0, count).map(({ name, icon }) => (
      <BottomNavigationItem key={name} icon={icon}>
        {name}
      </BottomNavigationItem>
    ))}
  </BottomNavigation>
);

const action = (
  <BottomNavigationAction aria-label="New">
    <Plus />
  </BottomNavigationAction>
);

/** The line spans its container, so here the container fits it. */
export const Playground: Story = {
  render: (args) => (
    <div className="w-max max-w-full">
      <Bar {...args} />
    </div>
  ),
};

/** The Figma "Bottom item": every style, default and active. */
export const AllStates: Story = {
  render: () => (
    <FigmaMatrix
      title="Bottom item"
      columns={['Default', 'Active']}
      rows={['tiles', 'dock', 'line'] satisfies BottomNavigationVariant[]}
      render={(variant, state) => (
        <BottomNavigation
          variant={variant}
          value={state === 'Active' ? 'Home' : ''}
          aria-label={`${variant} ${state}`}
          className={variant === 'line' ? 'w-24 [&>div]:shadow-none' : '[&>div]:shadow-none'}
        >
          <BottomNavigationItem icon={<House />}>Home</BottomNavigationItem>
        </BottomNavigation>
      )}
    />
  ),
};

export const TileBar: Story = {
  render: () => (
    <div className="flex w-max max-w-full flex-col gap-6 rounded-xl bg-surface p-6 pb-10">
      <Bar shape="rounded" defaultValue="Home" aria-label="Rounded" />
      <Bar shape="full" defaultValue="Home" aria-label="Full" />
    </div>
  ),
};

const Phone = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <figure className="flex flex-col items-center gap-2.5">
    <div className="relative h-160 w-90 overflow-hidden rounded-[40px] bg-bg shadow-soft-4">
      <div className="absolute top-8 left-6 h-5.5 w-35 rounded-full bg-row-hover" />
      {[76, 200, 324, 448].map((top) => (
        <div
          key={top}
          className="absolute left-6 h-27 w-78 rounded-xl bg-surface-raised"
          style={{ top }}
        />
      ))}
      {children}
    </div>
    <figcaption className="text-body-sm-medium text-text-muted">{caption}</figcaption>
  </figure>
);

export const Examples: Story = {
  render: () => (
    <div className="grid w-max grid-cols-4 gap-8 rounded-xl bg-surface p-6">
      {(['rounded', 'full'] as const).map((shape) => (
        <Phone key={shape} caption={shape === 'full' ? 'Tiles, full' : 'Tiles'}>
          <Bar
            shape={shape}
            defaultValue="Home"
            aria-label={`Tiles ${shape}`}
            className="absolute bottom-4 left-4.25"
          />
        </Phone>
      ))}
      {(['rounded', 'full'] as const).map((shape) => (
        <Phone
          key={shape}
          caption={shape === 'full' ? 'Tiles with action, full' : 'Tiles with action'}
        >
          <Bar
            shape={shape}
            count={3}
            defaultValue="Projects"
            action={action}
            aria-label={`Tiles with action ${shape}`}
            className={shape === 'full' ? 'absolute bottom-4 left-6' : 'absolute bottom-4 left-4'}
          />
        </Phone>
      ))}
      <Phone caption="Dock">
        <Bar
          variant="dock"
          defaultValue="Home"
          aria-label="Dock"
          className="absolute bottom-4 left-1/2 -translate-x-1/2"
        />
      </Phone>
      <Phone caption="Line">
        <Bar variant="line" defaultValue="Home" aria-label="Line" className="absolute bottom-0" />
      </Phone>
    </div>
  ),
};

const variants = ['tiles', 'dock', 'line'] satisfies BottomNavigationVariant[];
const places = ['Home', 'Projects', 'Alerts', 'Profile'];

/**
 * Everything that can change from outside: the destination, having none (a
 * screen the bar does not list) and the action, which also removes itself.
 */
export const Motion: Story = {
  args: { defaultValue: undefined },
  render: function Render(args) {
    const [value, setValue] = useState('Home');
    const [withAction, setWithAction] = useState(false);
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setValue('')}>
            Go elsewhere
          </Button>
          <Button size="sm" variant="outline" onClick={() => setValue('Alerts')}>
            Go to Alerts
          </Button>
          <Button size="sm" variant="outline" onClick={() => setWithAction(!withAction)}>
            Toggle action
          </Button>
        </div>
        <Bar
          {...args}
          count={3}
          value={value}
          onValueChange={setValue}
          action={
            withAction ? (
              <BottomNavigationAction aria-label="New" onClick={() => setWithAction(false)}>
                <Plus />
              </BottomNavigationAction>
            ) : undefined
          }
        />
      </div>
    );
  },
};

/** Labels wrap and the bar grows: nothing is cut off or pushes the page wider. */
export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-90 flex-col gap-6">
      {variants.map((variant) => (
        <BottomNavigation
          key={variant}
          variant={variant}
          defaultValue="Benachrichtigungen"
          aria-label={`Long labels, ${variant}`}
          action={action}
        >
          <BottomNavigationItem icon={<House />}>Home</BottomNavigationItem>
          <BottomNavigationItem icon={<Bell />}>Benachrichtigungen</BottomNavigationItem>
          <BottomNavigationItem icon={<Folder />}>Shared with my team</BottomNavigationItem>
          <BottomNavigationItem icon={<User />}>Profile</BottomNavigationItem>
        </BottomNavigation>
      ))}
    </div>
  ),
};

/**
 * Destinations that come and go, as a role or a setting might have it: at
 * either end, in the middle and the current one.
 */
export const ItemsComingAndGoing: Story = {
  args: { defaultValue: undefined },
  render: function Render(args) {
    const [value, setValue] = useState('Home');
    const [names, setNames] = useState(['Home', 'Alerts']);
    const toggle = (name: string) =>
      setNames((shown) =>
        places.filter((place) => (place === name) !== shown.includes(place)),
      );
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4">
        <div className="flex flex-wrap gap-2">
          {places.map((name) => (
            <Button key={name} size="sm" variant="outline" onClick={() => toggle(name)}>
              Toggle {name}
            </Button>
          ))}
        </div>
        <BottomNavigation {...args} value={value} onValueChange={setValue}>
          {destinations
            .filter(({ name }) => names.includes(name))
            .map(({ name, icon }) => (
              <BottomNavigationItem key={name} data-name={name} icon={icon}>
                {name}
              </BottomNavigationItem>
            ))}
        </BottomNavigation>
      </div>
    );
  },
};

/** With `href` the destinations are links. */
export const Links: Story = {
  render: () => (
    <BottomNavigation defaultValue="#home">
      {places.map((name) => (
        <BottomNavigationItem
          key={name}
          href={`#${name.toLowerCase()}`}
          icon={destinations.find((destination) => destination.name === name)!.icon}
        >
          {name}
        </BottomNavigationItem>
      ))}
    </BottomNavigation>
  ),
};

/** A disabled action keeps its place and takes no press. */
export const DisabledAction: Story = {
  render: () => (
    <Bar
      count={3}
      defaultValue="Home"
      action={
        <BottomNavigationAction aria-label="New" disabled>
          <Plus />
        </BottomNavigationAction>
      }
    />
  ),
};

/** The action joins the bar, changes and leaves from screen to screen. */
export const ActionComingAndGoing: Story = {
  render: function Render() {
    const [value, setValue] = useState('Home');
    return (
      <Bar
        value={value}
        onValueChange={setValue}
        count={3}
        action={
          value === 'Projects' ? (
            action
          ) : value === 'Alerts' ? (
            <BottomNavigationAction aria-label="Mark all read">
              <Check />
            </BottomNavigationAction>
          ) : undefined
        }
      />
    );
  },
};
