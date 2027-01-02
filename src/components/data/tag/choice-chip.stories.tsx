import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { pseudoStates, StateMatrix } from '../../../stories/state-matrix';
import { Button } from '../../forms/button';
import { ToggleGroup } from '../../forms/toggle';
import { ChoiceChip, type ChoiceChipSize } from './choice-chip';
import { TagGroup } from './tag-group';

const sizes: ChoiceChipSize[] = ['sm', 'md'];

const meta = {
  title: 'Data/Choice chip',
  component: ChoiceChip,
  args: { children: 'Design', size: 'sm', disabled: false },
  argTypes: { size: { control: 'inline-radio', options: sizes } },
} satisfies Meta<typeof ChoiceChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  parameters: pseudoStates,
  render: () => (
    <StateMatrix
      title="Choice chip"
      rows={['sm off', 'sm selected', 'md off', 'md selected']}
      states={['default', 'hover', 'pressed', 'focus', 'disabled']}
      render={(row, state) => (
        <ChoiceChip
          size={row.startsWith('sm') ? 'sm' : 'md'}
          pressed={row.endsWith('selected')}
          disabled={state === 'disabled'}
        >
          Design
        </ChoiceChip>
      )}
    />
  ),
};

const teams = ['All', 'Design', 'Engineering', 'Marketing', 'Sales', 'Support'];

/** A wrapping row: a chip that no longer fits its line glides to the next one. */
export const Filters: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4 rounded-xl bg-surface p-6">
      <h2 className="text-heading-h5 text-text">Team members</h2>
      <TagGroup role="group" aria-label="Teams" data-testid="group" className="gap-2">
        {teams.map((team) => (
          <ChoiceChip key={team} size="md" defaultPressed={team === 'Design'}>
            {team}
          </ChoiceChip>
        ))}
      </TagGroup>
      <p className="text-body-sm text-text-muted">Below the chips.</p>
    </div>
  ),
};

/**
 * In a `ToggleGroup` the chips are one Tab stop, moved in with arrows. Rendered
 * as a `TagGroup`, a chip that changes line glides there.
 */
export const InToggleGroup: Story = {
  render: function Render() {
    const [value, setValue] = useState<string[]>(['Design']);
    const [list, setList] = useState(teams.slice(1));
    const toggle = () =>
      setList(teams.slice(1).filter((t) => list.includes(t) !== (t === 'Engineering')));
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={toggle}>
          Toggle Engineering
        </Button>
        <ToggleGroup
          variant="separate"
          multiple
          value={value}
          onValueChange={setValue}
          aria-label="Teams"
          render={<TagGroup className="gap-2" />}
        >
          {list.map((team) => (
            <ChoiceChip key={team} value={team} data-testid={team}>
              {team}
            </ChoiceChip>
          ))}
        </ToggleGroup>
        <p className="text-body-sm text-text-muted">{value.length} selected</p>
      </div>
    );
  },
};

export const Content: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col items-start gap-3 rounded-xl bg-surface p-6">
      <ChoiceChip data-testid="long" defaultPressed>
        A very long filter name that does not fit into the narrow column
      </ChoiceChip>
      <ChoiceChip aria-label="Empty">{''}</ChoiceChip>
      <ChoiceChip>A</ChoiceChip>
    </div>
  ),
};
