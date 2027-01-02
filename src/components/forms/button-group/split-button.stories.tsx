import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator } from '../../overlays/menu';
import type { ButtonSize } from '../button/button-styles';
import { type ButtonGroupVariant } from './button-group';
import { SplitButton } from './split-button';

const variants: ButtonGroupVariant[] = ['primary', 'secondary', 'soft'];
const sizes: ButtonSize[] = ['sm', 'md', 'lg'];

const items = (
  <>
    <MenuItem>Schedule</MenuItem>
    <MenuItem>Save as draft</MenuItem>
    <MenuSeparator />
    <MenuItem variant="danger">Discard</MenuItem>
  </>
);

const meta = {
  title: 'Forms/SplitButton',
  component: SplitButton,
  args: {
    children: 'Publish',
    variant: 'primary',
    size: 'md',
    loading: false,
    disabled: false,
    menuLabel: 'More publishing options',
    menu: items,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    menu: { control: false },
    menuProps: { control: false },
    groupProps: { control: false },
    leadingIcon: { control: false },
    trailingIcon: { control: false },
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="flex justify-center">
      <SplitButton {...args} />
    </div>
  ),
};

const strategies = {
  merge: ['Create a merge commit', 'Merge pull request'],
  squash: ['Squash and merge', 'Squash 12 commits and merge'],
  rebase: ['Rebase and merge', 'Rebase and merge'],
} as const;

/** Choosing from the menu changes the main action: its label eases to the new width. */
export const Merge: Story = {
  args: { menuLabel: 'More merge options', groupProps: { 'aria-label': 'Merging' } },
  render: function Render(args) {
    const [strategy, setStrategy] = useState<keyof typeof strategies>('merge');
    return (
      <div className="flex justify-center">
        <SplitButton
          {...args}
          menu={
            <MenuRadioGroup
              aria-label="Merge strategy"
              value={strategy}
              onValueChange={setStrategy}
            >
              {Object.entries(strategies).map(([value, [option]]) => (
                <MenuRadioItem key={value} value={value} closeOnClick>
                  {option}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          }
        >
          {strategies[strategy][1]}
        </SplitButton>
      </div>
    );
  },
};

/** The menu does not open while the main action runs. */
export const Loading: Story = {
  render: function Render(args) {
    const [loading, setLoading] = useState(false);
    return (
      <div className="flex justify-center">
        <SplitButton
          {...args}
          loading={loading}
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 2000);
          }}
        />
      </div>
    );
  },
};

export const LongContent: Story = {
  args: {
    children: 'Publish the whole quarterly report to everyone in the company',
    menu: <MenuItem>Schedule it for the first Monday of the next quarter</MenuItem>,
  },
};
