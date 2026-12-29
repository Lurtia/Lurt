import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';

import { pseudoStates, StateMatrix, type MatrixState } from '../../../stories/state-matrix';
import type { ButtonSize, ButtonVariant } from './button-styles';
import { IconButton } from './icon-button';

const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'soft', 'danger'];
const sizes: ButtonSize[] = ['sm', 'md', 'lg'];
const states: MatrixState[] = ['default', 'hover', 'pressed', 'focus', 'disabled', 'loading'];
const rows = variants.flatMap((variant) => sizes.map((size) => `${variant} · ${size}` as const));

const meta = {
  title: 'Forms/IconButton',
  component: IconButton,
  args: {
    'aria-label': 'Add',
    children: <Plus />,
    variant: 'primary',
    size: 'sm',
    loading: false,
    disabled: false,
  },
  argTypes: {
    variant: { control: 'select', options: [...variants, 'ghost-neutral', 'ghost-danger'] },
    size: { control: 'inline-radio', options: ['2xs', 'xs', ...sizes] },
    children: { control: false },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: pseudoStates,
  render: () => (
    <StateMatrix
      title="Icon button"
      rows={rows}
      states={states}
      render={(row, state) => {
        const [variant, size] = row.split(' · ') as [ButtonVariant, ButtonSize];
        return (
          <IconButton
            aria-label="Add"
            variant={variant}
            size={size}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          >
            <Plus />
          </IconButton>
        );
      }}
    />
  ),
};
