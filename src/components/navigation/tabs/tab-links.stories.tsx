import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type MouseEvent } from 'react';

import { Button } from '../../forms/button/button';
import { TabLink, TabLinks } from './tab-links';
import type { TabsVariant } from './tabs';

const sections = ['Overview', 'Issues', 'Deployments', 'Settings'];

/** A router would change the page; the stories only change the open link. */
function Project({
  variant = 'underline',
  names = sections,
  first = 'Overview',
  className,
}: {
  variant?: TabsVariant;
  names?: string[];
  first?: string | null;
  className?: string;
}) {
  const [open, setOpen] = useState(first);
  return (
    <TabLinks aria-label="Project" variant={variant} {...(className ? { className } : {})}>
      {names.map((name) => (
        <TabLink
          key={name}
          href={`#${name.toLowerCase()}`}
          current={name === open}
          onClick={(event: MouseEvent) => {
            event.preventDefault();
            setOpen(name);
          }}
        >
          {name}
        </TabLink>
      ))}
    </TabLinks>
  );
}

function Changing({ variant }: { variant: TabsVariant }) {
  const [billing, setBilling] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <Project variant={variant} names={billing ? [...sections, 'Billing'] : sections} />
      <Button variant="secondary" size="sm" onClick={() => setBilling((now) => !now)}>
        Toggle billing
      </Button>
    </div>
  );
}

const meta = {
  title: 'Navigation/TabLinks',
  component: TabLinks,
  args: { variant: 'underline' },
  argTypes: { variant: { control: 'inline-radio', options: ['underline', 'pill'] } },
  render: ({ variant = 'underline' }) => <Project variant={variant} />,
} satisfies Meta<typeof TabLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Pill: Story = { args: { variant: 'pill' } };

export const Changes: Story = {
  render: ({ variant = 'underline' }) => <Changing variant={variant} />,
};

export const Narrow: Story = {
  render: ({ variant = 'underline' }) => (
    <div className="w-72 max-w-full">
      <Project
        variant={variant}
        names={[...sections, 'Members', 'Billing', 'Integrations']}
        first="Billing"
      />
    </div>
  ),
};
