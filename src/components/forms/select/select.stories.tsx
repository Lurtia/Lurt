import type { Meta, StoryObj } from '@storybook/react-vite';

import { Select, type SelectOptions } from './select';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'open', 'filled', 'error', 'disabled'] as const;

const sorting: SelectOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Alphabetical' },
  { value: 'archived', label: 'Archived', disabled: true },
];

const food: SelectOptions = [
  {
    label: 'Fruit',
    options: [
      { value: 'apple', label: 'Apple' },
      { value: 'pear', label: 'Pear' },
    ],
  },
  {
    label: 'Vegetables',
    options: [
      { value: 'carrot', label: 'Carrot' },
      { value: 'potato', label: 'Potato' },
    ],
  },
];

const cities: SelectOptions = [
  { value: 'berlin', label: 'Berlin' },
  { value: 'lisbon', label: 'Lisbon' },
  { value: 'warsaw', label: 'Warsaw' },
];

const teams: SelectOptions = [
  { value: 'design', label: 'Design' },
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'mobile', label: 'Mobile' },
];

const meta = {
  title: 'Forms/Select',
  component: Select,
  args: { label: 'Label', helper: 'Helper text', options: sorting, size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    searchable: { control: 'boolean' },
    disabled: { control: 'boolean' },
    options: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70">
      <Select {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: { hover: ["[data-state-cell='hover'] [data-field-control]"] },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(6,280px)] gap-x-5 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        states.map((state) => (
          <div
            key={`${size}-${state}`}
            data-state-cell={state}
            // A real open select shows one popup at a time, so the matrix draws the border.
            className={state === 'open' ? '[&_[data-field-control]]:border-accent! [&_[data-field-control]]:outline-accent! [&_svg]:rotate-180' : undefined}
          >
            <Select
              size={size}
              label="Label"
              helper="Helper text"
              options={[
                { value: 'lurt', label: 'Lurt' },
                { value: 'wrong', label: 'Wrong value' },
              ]}
              defaultValue={state === 'filled' ? 'lurt' : state === 'error' ? 'wrong' : null}
              error={state === 'error' ? 'This field is required.' : undefined}
              disabled={state === 'disabled'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

/** The four menu types: simple, grouped, with search and multiple. Open them. */
export const MenuTypes: Story = {
  render: () => (
    <div className="flex h-96 w-max items-start gap-5">
      <div className="w-70">
        <Select size="md" label="Sort by" options={sorting} defaultValue="newest" />
      </div>
      <div className="w-70">
        <Select size="md" label="Food" options={food} defaultValue="pear" />
      </div>
      <div className="w-70">
        <Select size="md" label="City" options={cities} searchable />
      </div>
      <div className="w-70">
        <Select
          size="md"
          label="Teams"
          options={teams}
          multiple
          defaultValue={['design', 'frontend']}
        />
      </div>
    </div>
  ),
};

export const SearchWithGroups: Story = {
  render: () => (
    <div className="h-96 w-70">
      <Select size="md" label="Food" options={food} searchable multiple />
    </div>
  ),
};

/** The menu is as wide as the field; under 10rem it stays 10rem, centred on the field. */
export const Widths: Story = {
  render: () => (
    <div className="flex h-96 w-max items-start gap-24 px-12">
      {['w-24', 'w-40', 'w-100'].map((width) => (
        <div key={width} className={width}>
          <Select size="md" label="Sort by" options={sorting} />
        </div>
      ))}
    </div>
  ),
};
