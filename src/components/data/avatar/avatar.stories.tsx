import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bot, Users } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Avatar, type AvatarColor, type AvatarSize, type AvatarStatus } from './avatar';
import { AvatarGroup } from './avatar-group';

const sizes: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const colors: AvatarColor[] = ['blue', 'violet', 'pink', 'green', 'amber', 'cyan'];

// A picture that needs no network.
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><rect width="72" height="72" fill="#7a9e7e"/><circle cx="36" cy="30" r="14" fill="#f2d3b3"/><path d="M8 72c2-18 14-24 28-24s26 6 28 24z" fill="#2b4a6f"/></svg>',
)}`;

const otherPicture = picture.replace('7a9e7e', 'b0788f').replace('2b4a6f', '4f3b6e');

const hash = (text: string) =>
  [...text].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % colors.length;

const meta = {
  title: 'Data/Avatar',
  component: Avatar,
  args: { initials: 'AK', size: 'lg' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    color: { control: 'inline-radio', options: [undefined, ...colors] },
    status: { control: 'inline-radio', options: [undefined, 'online', 'away', 'busy', 'offline'] },
    icon: { control: false },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <section className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[100px_repeat(6,86px)] items-center gap-y-8">
        <span />
        {sizes.map((size) => (
          <span key={size} className="text-body-xs-semibold text-text-muted uppercase">
            {size}
          </span>
        ))}
        {(['Initials', 'Icon', 'Image'] as const).map((type) => (
          <div key={type} className="contents">
            <span className="text-body-2xs text-text-muted">{type}</span>
            {sizes.map((size) => (
              <div key={size}>
                {type === 'Initials' ? <Avatar size={size} initials="AK" /> : null}
                {type === 'Icon' ? <Avatar size={size} /> : null}
                {/* An address that never answers shows the placeholder. */}
                {type === 'Image' ? <Avatar size={size} src="data:image/png;base64,AA" /> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-col gap-5 rounded-xl bg-surface p-6">
      <div className="flex gap-4">
        <Avatar size="lg" color="blue" initials="AK" alt="Anna Kowalska" status="online" />
        <Avatar size="lg" color="violet" initials="MN" alt="Marek Nowak" status="online" />
        <Avatar size="lg" color="pink" initials="JS" alt="Julia Sikora" status="online" />
      </div>
      <AvatarGroup aria-label="Members">
        <Avatar color="blue" initials="AK" />
        <Avatar color="violet" initials="MN" />
        <Avatar color="pink" initials="JS" />
        <Avatar color="green" initials="PW" />
        <Avatar color="amber" initials="+5" />
      </AvatarGroup>
      <div className="flex flex-wrap gap-4">
        {colors.map((color) => (
          <Avatar key={color} size="lg" color={color} initials="AK" />
        ))}
      </div>
    </div>
  ),
};

/** Every size of group, each as far over the one before as its initials allow. */
export const Groups: Story = {
  render: () => (
    <div className="flex w-max flex-col items-start gap-4 rounded-xl bg-surface p-6">
      {sizes.map((size) => (
        <AvatarGroup key={size} size={size} aria-label={`Members, ${size}`}>
          <Avatar color="blue" initials="AK" />
          <Avatar color="violet" initials="MN" />
          <Avatar color="pink" initials="JS" />
          <Avatar color="green" initials="PW" />
          <Avatar color="amber" initials="+5" />
        </AvatarGroup>
      ))}
    </div>
  ),
};

const presence: AvatarStatus[] = ['online', 'away', 'busy', 'offline'];

/** The four statuses in every size, and one that changes. */
export const Statuses: Story = {
  render: function Render() {
    const [index, setIndex] = useState(0);
    const status = presence[index % presence.length]!;
    return (
      <section className="flex w-max flex-col items-start gap-6 rounded-xl bg-surface p-6">
        <div className="grid grid-cols-[80px_repeat(6,80px)] items-center gap-y-4">
          {presence.map((each) => (
            <div key={each} className="contents">
              <span className="text-body-xs-semibold text-text-muted capitalize">{each}</span>
              {sizes.map((size) => (
                <div key={size}>
                  <Avatar size={size} initials="AK" color="blue" status={each} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Avatar
            data-testid="changing"
            size="2xl"
            initials="MN"
            color="violet"
            alt="Marek Nowak"
            status={status}
          />
          <Button variant="secondary" onClick={() => setIndex(index + 1)}>
            Change status
          </Button>
        </div>
      </section>
    );
  },
};

/**
 * The picture and the dot fade in and out, and new initials fade over the old. A
 * member who joins fades in as it slides into place, and the others move over,
 * with whatever follows the row.
 */
export const Motion: Story = {
  render: function Render() {
    const [shown, setShown] = useState(false);
    const [second, setSecond] = useState(false);
    const [missing, setMissing] = useState(false);
    const [bot, setBot] = useState(false);
    const [members, setMembers] = useState(['AK', 'MN', 'JS']);
    const [joined, setJoined] = useState(0);
    const [rest, setRest] = useState(0);
    const join = (at: 'start' | 'end') => {
      const next = `M${joined + 1}`;
      setMembers((list) => (at === 'start' ? [next, ...list] : [...list, next]));
      setJoined(joined + 1);
    };
    const button = (label: string, onClick: () => void) => (
      <Button variant="secondary" onClick={onClick}>
        {label}
      </Button>
    );
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <div className="flex gap-4">
          <Avatar
            data-testid="person"
            size="2xl"
            initials="AK"
            src={shown ? (second ? otherPicture : picture) : undefined}
            status={shown ? 'online' : undefined}
          />
          {/* An address that never answers leaves the placeholder. */}
          <Avatar
            data-testid="nameless"
            size="2xl"
            src={missing ? 'data:image/png;base64,AA' : undefined}
          />
          <Avatar data-testid="kind" size="2xl" icon={bot ? <Bot /> : <Users />} />
        </div>
        <div className="flex flex-wrap gap-2">
          {button('Toggle picture and status', () => setShown(!shown))}
          {button('Change picture', () => setSecond(!second))}
          {button('Toggle missing picture', () => setMissing(!missing))}
          {button('Change icon', () => setBot(!bot))}
        </div>
        <div className="flex items-center gap-3">
          <AvatarGroup data-testid="group" size="lg" aria-label="Members">
            {members.map((initials) => (
              // The colour follows the person, not their place in the row.
              <Avatar key={initials} initials={initials} color={colors[hash(initials)]} />
            ))}
            {rest ? <Avatar key="rest" initials={`+${rest}`} /> : null}
          </AvatarGroup>
          <span data-testid="after" className="text-body-sm text-text-muted">
            on this file
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {button('Add', () => join('end'))}
          {button('Add first', () => join('start'))}
          {button('Remove first', () => setMembers((list) => list.slice(1)))}
          {button('Remove last', () => setMembers((list) => list.slice(0, -1)))}
          {button('Reverse', () => setMembers((list) => [...list].reverse()))}
          {button('Toggle rest', () => setRest(rest ? 0 : 5))}
          {button('Count up', () => setRest(rest + 1))}
        </div>
      </div>
    );
  },
};

const names: Record<string, string> = {
  AK: 'Anna Kowalska',
  MN: 'Marek Nowak',
  JS: 'Julia Sikora',
  PW: 'Piotr Wrona',
};

/** A member may be wrapped, in a link to their page say: it moves as the others do. */
export const Linked: Story = {
  render: function Render() {
    const [members, setMembers] = useState(['AK', 'MN', 'JS']);
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <AvatarGroup data-testid="group" size="lg" aria-label="Members">
          {members.map((initials) => (
            <a
              key={initials}
              href={`#${initials}`}
              // Positioned, so that the avatar before it is not drawn over the ring.
              className="relative flex rounded-full outline-hidden motion-state focus-visible:shadow-focus-accent"
            >
              <Avatar initials={initials} alt={names[initials]} color={colors[hash(initials)]} />
            </a>
          ))}
        </AvatarGroup>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setMembers((list) => [...list, 'PW'])}>
            Add
          </Button>
          <Button variant="secondary" onClick={() => setMembers((list) => list.slice(1))}>
            Remove first
          </Button>
        </div>
      </div>
    );
  },
};

/**
 * `keepMounted` puts the picture in the page before it has loaded, which lazy
 * loading needs. It is not seen until it has.
 */
export const Lazy: Story = {
  render: function Render() {
    const [shown, setShown] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Avatar
          data-testid="lazy"
          size="2xl"
          initials="AK"
          // The tests answer this address, slowly. Nothing else does.
          src={shown ? 'lazy-picture.svg' : undefined}
          imageProps={{ keepMounted: true, loading: 'lazy' }}
        />
        <Button variant="secondary" onClick={() => setShown(!shown)}>
          Toggle picture
        </Button>
      </div>
    );
  },
};

/** Missing, empty and too much: what a list of real people brings. */
export const Content: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
      <div className="flex gap-4">
        <Avatar size="lg" initials="WWW" />
        <Avatar size="lg" initials="ABCDEFGHIJKLMNOP" />
        <Avatar size="lg" initials="" />
        <Avatar size="lg" />
      </div>
      <AvatarGroup aria-label="Nobody yet">{[]}</AvatarGroup>
      <AvatarGroup aria-label="One member">
        <Avatar color="blue" initials="AK" alt="Anna Kowalska" />
      </AvatarGroup>
      {/* A long list ends with how many more there are. */}
      <AvatarGroup aria-label="A large team">
        {['AK', 'MN', 'JS', 'PW', 'OL', 'TB', 'KZ'].map((initials) => (
          <Avatar key={initials} initials={initials} color={colors[hash(initials)]} />
        ))}
        <Avatar initials="+93" alt="93 more" />
      </AvatarGroup>
    </div>
  ),
};

/** Next to a written name the initials say nothing: only the status is read. */
export const NextToAName: Story = {
  render: () => (
    <ul className="flex flex-col gap-3 rounded-xl bg-surface p-6 text-body-sm">
      {[
        ['AK', 'Anna Kowalska'],
        ['MN', 'Marek Nowak'],
      ].map(([initials, name], index) => (
        <li key={name} className="flex items-center gap-3">
          <Avatar
            size="lg"
            initials={initials as string}
            status={index === 0 ? 'online' : undefined}
          />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  ),
};
