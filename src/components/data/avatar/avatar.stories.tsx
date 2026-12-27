import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Avatar, type AvatarColor, type AvatarSize } from './avatar';
import { AvatarGroup } from './avatar-group';

const sizes: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const colors: AvatarColor[] = ['blue', 'violet', 'pink', 'green', 'amber', 'cyan'];

// A picture that needs no network.
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><rect width="72" height="72" fill="#7a9e7e"/><circle cx="36" cy="30" r="14" fill="#f2d3b3"/><path d="M8 72c2-18 14-24 28-24s26 6 28 24z" fill="#2b4a6f"/></svg>',
)}`;

const hash = (text: string) =>
  [...text].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % colors.length;

const meta = {
  title: 'Data/Avatar',
  component: Avatar,
  args: { initials: 'AK', size: 'lg', status: false },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    color: { control: 'inline-radio', options: [undefined, ...colors] },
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
        <Avatar size="lg" color="blue" initials="AK" alt="Anna Kowalska" status />
        <Avatar size="lg" color="violet" initials="MN" alt="Marek Nowak" status />
        <Avatar size="lg" color="pink" initials="JS" alt="Julia Sikora" status />
      </div>
      <AvatarGroup aria-label="Members">
        <Avatar color="blue" initials="AK" />
        <Avatar color="violet" initials="MN" />
        <Avatar color="pink" initials="JS" />
        <Avatar color="green" initials="PW" />
        <Avatar color="amber" initials="+5" />
      </AvatarGroup>
      <div className="flex gap-4">
        {colors.map((color) => (
          <Avatar key={color} size="lg" color={color} initials="AK" />
        ))}
      </div>
    </div>
  ),
};

/**
 * The picture fades in and out, the dot too. A member who joins fades in as it
 * slides into place, and the others move over, ahead of the "+5" or at the end.
 */
export const Motion: Story = {
  render: function Render() {
    const [shown, setShown] = useState(false);
    const [members, setMembers] = useState(['AK', 'MN', 'JS']);
    const [joined, setJoined] = useState(0);
    const [rest, setRest] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Avatar size="2xl" initials="AK" src={shown ? picture : undefined} status={shown} />
        <Button variant="secondary" onClick={() => setShown(!shown)}>
          Toggle picture and status
        </Button>
        <AvatarGroup size="lg">
          {members.map((initials) => (
            // The colour follows the person, not their place in the row.
            <Avatar key={initials} initials={initials} color={colors[hash(initials)]} />
          ))}
          {rest ? <Avatar key="rest" initials="+5" /> : null}
        </AvatarGroup>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setMembers((list) => [...list, `M${joined + 1}`]);
              setJoined(joined + 1);
            }}
          >
            Add
          </Button>
          <Button variant="secondary" onClick={() => setMembers((list) => list.slice(1))}>
            Remove first
          </Button>
          <Button variant="secondary" onClick={() => setMembers((list) => list.slice(0, -1))}>
            Remove last
          </Button>
          <Button variant="secondary" onClick={() => setRest(!rest)}>
            Toggle +5
          </Button>
        </div>
      </div>
    );
  },
};
