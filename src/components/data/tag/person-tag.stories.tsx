import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { pseudoStates, StateMatrix } from '../../../stories/state-matrix';
import { Button } from '../../forms/button/button';
import { PersonTag } from './person-tag';
import { TagGroup } from './tag-group';

const meta = {
  title: 'Data/Person tag',
  component: PersonTag,
  args: { name: 'Anna Kowalska', removable: true, disabled: false },
} satisfies Meta<typeof PersonTag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: {
    pseudo: { ...pseudoStates.pseudo, focusVisible: ["[data-matrix='focus'] button"] },
  },
  render: () => (
    <div className="[&_section>div]:grid-cols-[40px_repeat(4,180px)]!">
      <StateMatrix
        title="Person tag"
        rows={['lg']}
        states={['default', 'hover', 'focus', 'disabled']}
        render={(_, state) => (
          <PersonTag name="Anna Kowalska" disabled={state === 'disabled'} removable />
        )}
      />
    </div>
  ),
};

const people = ['Anna Kowalska', 'Marek Nowak', 'Julia Sikora', 'Ola Wiśniewska'];

export const Recipients: Story = {
  render: function Render() {
    const [to, setTo] = useState(people);
    return (
      <div className="flex w-130 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <TagGroup aria-label="Recipients" className="w-full">
          {to.map((name) => (
            <PersonTag
              key={name}
              name={name}
              onOpenChange={() => setTo((all) => all.filter((one) => one !== name))}
            />
          ))}
        </TagGroup>
        <Button variant="secondary" onClick={() => setTo(people)}>
          Restore
        </Button>
      </div>
    );
  },
};

export const Content: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col items-start gap-3 rounded-xl bg-surface p-6">
      <PersonTag
        data-testid="long"
        name="Maria Konstantynopolitańczykowianka-Brzęczyszczykiewicz"
        removable
      />
      <PersonTag name="Cher" color="violet" removable />
      <PersonTag name="Read only" />
      <PersonTag name="" initials="?" removable />
    </div>
  ),
};
