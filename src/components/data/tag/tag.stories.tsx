import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tag as TagIcon } from 'lucide-react';
import { useState } from 'react';

import { pseudoStates, StateMatrix } from '../../../stories/state-matrix';
import { Button } from '../../forms/button/button';
import { Tag, type TagTone } from './tag';
import { TagGroup } from './tag-group';
import type { TagSize } from './tag-pill';

const tones: TagTone[] = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];
const sizes: TagSize[] = ['sm', 'md', 'lg'];

const meta = {
  title: 'Data/Tag',
  component: Tag,
  args: { children: 'Design', tone: 'neutral', size: 'sm', removable: true, disabled: false },
  argTypes: {
    tone: { control: 'inline-radio', options: tones },
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: {
    pseudo: { ...pseudoStates.pseudo, focusVisible: ["[data-matrix='focus'] button"] },
  },
  render: () => (
    <div className="flex flex-col gap-4">
      {sizes.map((size) => (
        <StateMatrix
          key={size}
          title={`Tag ${size.toUpperCase()}`}
          rows={tones}
          states={['default', 'hover', 'focus', 'disabled']}
          render={(tone, state) => (
            <Tag tone={tone} size={size} disabled={state === 'disabled'}>
              Design
            </Tag>
          )}
        />
      ))}
    </div>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-160 max-w-full flex-col gap-4 rounded-xl bg-surface p-6">
      <div className="flex flex-wrap gap-1.5">
        <Tag removable={false} tone="info">
          Frontend
        </Tag>
        <Tag removable={false}>Menu</Tag>
        <Tag removable={false} tone="success">
          Ready
        </Tag>
        <Tag removable={false}>v2.4</Tag>
        <Tag removable={false} tone="danger">
          Bug
        </Tag>
      </div>
      <Filters />
    </div>
  ),
};

const initial = ['Status: Active', 'Joined in 2026', 'Full time'];

function Filters() {
  const [filters, setFilters] = useState(initial);
  const without = (name: string) => () => setFilters((all) => all.filter((one) => one !== name));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-body-sm text-text-muted">Filtered by</span>
      <TagGroup aria-label="Filters" className="gap-2">
        {filters.map((name) => (
          <Tag
            key={name}
            data-testid={name.split(':')[0]}
            tone="accent"
            size="md"
            onOpenChange={without(name)}
          >
            {name}
          </Tag>
        ))}
      </TagGroup>
      <Button
        data-testid="clear"
        variant="ghost"
        onClick={() => setFilters(filters.length > 0 ? [] : initial)}
      >
        {filters.length > 0 ? 'Clear all' : 'Restore'}
      </Button>
    </div>
  );
}

const topics = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support', 'Finance', 'Legal'];

/** Removing and adding in a row that wraps. */
export const Group: Story = {
  render: function Render() {
    const [list, setList] = useState(topics);
    return (
      <div className="flex w-80 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setList(topics)}>
            Restore
          </Button>
          <Button variant="secondary" onClick={() => setList(list.slice(1))}>
            Remove first
          </Button>
          <Button
            variant="secondary"
            onClick={() => setList(topics.filter((t) => list.includes(t) !== (t === 'Design')))}
          >
            Toggle Design
          </Button>
        </div>
        <TagGroup aria-label="Topics" data-testid="group" className="w-full">
          {list.map((topic) => (
            <Tag
              key={topic}
              size="md"
              data-testid={topic}
              onOpenChange={() => setList((all) => all.filter((one) => one !== topic))}
            >
              {topic}
            </Tag>
          ))}
        </TagGroup>
        <p className="text-body-sm text-text-muted">Below the tags.</p>
      </div>
    );
  },
};

/** A tag of its own folds shut; `open` brings it back. */
export const Standalone: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={() => setOpen(!open)}>
          Toggle the tag
        </Button>
        <div className="flex h-8 items-center gap-2">
          <Tag removable={false}>Before</Tag>
          <Tag data-testid="tag" tone="accent" open={open} onOpenChange={setOpen}>
            Standalone tag
          </Tag>
          <Tag data-testid="after" removable={false}>
            After
          </Tag>
        </div>
      </div>
    );
  },
};

const statuses = ['Draft', 'Waiting for review', 'Done'];

/** A new label, the X and the icon come and go without a jump. */
export const Motion: Story = {
  render: function Render() {
    const [index, setIndex] = useState(0);
    const [removable, setRemovable] = useState(true);
    const [icon, setIcon] = useState(false);
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setIndex(index + 1)}>
            Next label
          </Button>
          <Button variant="secondary" onClick={() => setRemovable(!removable)}>
            Toggle X
          </Button>
          <Button variant="secondary" onClick={() => setIcon(!icon)}>
            Toggle icon
          </Button>
        </div>
        <Tag data-testid="tag" size="md" open removable={removable} icon={icon && <TagIcon />}>
          {statuses[index % statuses.length]}
        </Tag>
      </div>
    );
  },
};

// Colours of the user's own, as the labels of an issue tracker have them.
const labels = [
  { name: 'Design', color: '#d946ef' },
  { name: 'Backend', color: '#0ea5e9' },
  { name: 'Customer request', color: '#f97316' },
];

/** A dot in a colour the user picked, which is not one of the tones. */
export const CustomDot: Story = {
  render: function Render() {
    const [shown, setShown] = useState(true);
    return (
      <div className="flex w-max max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" aria-pressed={shown} onClick={() => setShown(!shown)}>
          Show colours
        </Button>
        <div className="flex gap-1.5">
          {labels.map(({ name, color }) => (
            <Tag key={name} data-testid={name} {...(shown ? { dotColor: color } : {})}>
              {name}
            </Tag>
          ))}
          <Tag data-testid="disabled" disabled {...(shown ? { dotColor: '#d946ef' } : {})}>
            Archived
          </Tag>
          <Tag removable={false} tone="success" dot>
            Shipped
          </Tag>
        </div>
      </div>
    );
  },
};

const long = 'A very long label that does not fit into the narrow column it was put in';

export const Content: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col items-start gap-3 rounded-xl bg-surface p-6">
      <Tag data-testid="long">{long}</Tag>
      <Tag data-testid="word" removable={false}>
        Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung
      </Tag>
      <Tag data-testid="empty">{''}</Tag>
      <Tag data-testid="letter">A</Tag>
      <Tag data-testid="icon" size="lg" icon={<TagIcon />}>
        With an icon
      </Tag>
      <p className="text-body-sm text-text">
        In a line of text <Tag removable={false}>Draft</Tag> it sits in the middle.
      </p>
      <TagGroup aria-label="Numbers">
        {Array.from({ length: 100 }, (_, index) => (
          <Tag key={index} removeLabel="Remove number">
            {index + 1}
          </Tag>
        ))}
      </TagGroup>
    </div>
  ),
};
