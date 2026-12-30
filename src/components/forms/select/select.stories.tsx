import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';

import { assignees, labels, statuses } from '../../../stories/rich-options';
import { Modal, ModalClose, ModalContent, ModalTrigger } from '../../overlays/modal';
import { Button } from '../button';
import { Select, type SelectOptions, type SelectProps } from './select';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'open', 'filled', 'error', 'disabled', 'loading'] as const;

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
    placeholder: { control: 'text' },
    searchable: { control: 'boolean' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    required: { control: 'boolean' },
    options: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  // A value is one option or a list of them: start over when that changes.
  render: (args) => (
    <div className="w-70 max-w-full">
      <Select key={String(args.multiple)} {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: { hover: ["[data-state-cell='hover'] [data-field-control]"] },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(7,280px)] gap-x-5 gap-y-6">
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
            className={
              state === 'open'
                ? '[&_[data-field-control]]:border-accent! [&_[data-field-control]]:outline-accent! [&_svg]:rotate-180'
                : undefined
            }
          >
            <Select
              size={size}
              label="Label"
              helper="Helper text"
              options={[
                { value: 'lurt', label: 'Lurt' },
                { value: 'wrong', label: 'Wrong value' },
              ]}
              defaultValue={
                state === 'filled' || state === 'loading'
                  ? 'lurt'
                  : state === 'error'
                    ? 'wrong'
                    : null
              }
              error={state === 'error' ? 'This field is required.' : undefined}
              disabled={state === 'disabled'}
              loading={state === 'loading'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

/** The four menu types: simple, grouped, with search and multiple. Open them. */
/** An icon, a colour dot or an avatar before each label, and before the picked one. */
export const RichOptions: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <Select label="Status" options={statuses} defaultValue="progress" />
      <Select label="Assignee" options={assignees} defaultValue="anna" searchable size="md" />
      <Select label="Labels" options={labels} multiple defaultValue={['bug', 'design']} />
      <Select label="Priority" options={statuses} size="lg" />
    </div>
  ),
};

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

const long = 'Everything that was changed in the last thirty days, newest first';
const word = 'Antidisestablishmentarianism'.repeat(3);

const longOptions: SelectOptions = [
  { value: 'long', label: long },
  { value: 'word', label: word },
  { label: `Archive: ${long}`, options: [{ value: 'old', label: 'Older' }] },
];

/** A long value is cut in the field and whole in the menu, where it wraps. */
export const LongContent: Story = {
  render: () => (
    <div className="flex h-112 w-70 max-w-full flex-col gap-4">
      <Select
        size="md"
        label={`${long} ${word}`}
        helper={long}
        options={longOptions}
        defaultValue="long"
      />
      <Select size="md" label="Search" options={longOptions} searchable multiple />
    </div>
  ),
};

const many: SelectOptions = Array.from({ length: 300 }, (_, index) => ({
  value: String(index + 1),
  label: `Option ${index + 1}`,
}));

/** No options, one, hundreds, and nothing but the field. */
export const Content: Story = {
  render: () => (
    <div className="flex h-112 w-70 max-w-full flex-col gap-4">
      <Select aria-label="No options" options={[]} />
      <Select aria-label="No options, searchable" options={[]} searchable />
      <Select aria-label="One option" options={[{ value: 'one', label: 'Only one' }]} />
      <Select aria-label="Many options" options={many} defaultValue="150" />
      <Select aria-label="Many options, searchable" options={many} searchable />
    </div>
  ),
};

/** Where there is no room below, the menu opens above the field. */
export const AtTheBottom: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="flex h-dvh w-70 flex-col justify-end p-4">
      <Select aria-label="Plain" options={cities} />
      <Select aria-label="Searchable" options={cities} searchable />
    </div>
  ),
};

const fruit = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
];
const more = [
  { value: 'cherry', label: 'Cherry' },
  { value: 'damson', label: 'Damson' },
];
const vegetables = { label: 'Vegetables', options: [{ value: 'leek', label: 'Leek' }] };

function MotionDemo(props: Partial<SelectProps<false>>) {
  const [loaded, setLoaded] = useState(true);
  const [extra, setExtra] = useState(false);
  const [value, setValue] = useState<string | null>(null);
  const options: SelectOptions = loaded ? [...fruit, ...(extra ? [...more, vegetables] : [])] : [];

  // The browser tests press the buttons by script, which leaves the menu open.
  return (
    <div className="flex h-112 items-start gap-6">
      <div className="w-70">
        <Select
          {...props}
          size="md"
          label="Food"
          options={options}
          value={value}
          onValueChange={setValue}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Button variant="secondary" onClick={() => setExtra((on) => !on)}>
          Toggle more options
        </Button>
        <Button variant="secondary" onClick={() => setLoaded((on) => !on)}>
          Toggle all options
        </Button>
        <Button variant="secondary" onClick={() => setValue((now) => (now ? null : 'banana'))}>
          Toggle value
        </Button>
      </div>
    </div>
  );
}

/** Options and the value change from outside. */
export const Motion: Story = {
  render: () => <MotionDemo />,
};

export const MotionSearch: Story = {
  render: () => <MotionDemo searchable />,
};

function FormDemo() {
  const [sent, setSent] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
  };
  return (
    <form className="flex h-112 w-70 max-w-full flex-col gap-4" onSubmit={submit}>
      <input aria-label="Before" className="rounded-full border border-line-input px-3" />
      <Select label="City" name="city" options={cities} required />
      <Select
        label="Teams"
        name="teams"
        options={teams}
        multiple
        searchable
        defaultValue={['design']}
      />
      <div className="flex gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="secondary">
          Reset
        </Button>
      </div>
      <output className="text-body-sm text-text">{sent}</output>
    </form>
  );
}

/** Submitted, validated and reset by the browser's own form. */
export const InForm: Story = {
  render: () => <FormDemo />,
};

/**
 * Open a menu and scroll its field out of the box: the menu fades away instead of
 * floating over what is around it, and comes back with its field.
 */
export const InScrollArea: Story = {
  render: () => (
    <div className="p-6">
      <div data-testid="area" className="h-48 w-80 overflow-auto rounded-xl bg-surface px-5">
        <div className="flex h-[900px] flex-col gap-4 pt-20">
          <Select label="City" options={cities} modal={false} />
          <Select label="Team" options={teams} modal={false} searchable />
        </div>
      </div>
    </div>
  ),
};

/** A disabled fieldset disables the fields in it, with a value or without. */
export const InFieldset: Story = {
  render: () => (
    <fieldset disabled className="flex w-70 max-w-full flex-col gap-4">
      <Select label="City" options={cities} />
      <Select label="Team" options={teams} defaultValue="design" />
    </fieldset>
  ),
};

/** The menu stays above the dialog, and Escape closes only the menu. */
export const InModal: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={<Button variant="secondary">Open dialog</Button>} />
      <ModalContent
        title="Preferences"
        actions={<ModalClose render={<Button variant="primary">Done</Button>} />}
      >
        <Select size="md" label="City" options={cities} />
        <Select size="md" label="Team" options={teams} searchable />
      </ModalContent>
    </Modal>
  ),
};

/** A menu portalled into an element of your own, here one far below the field. */
export const InContainer: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <div className="flex w-70 max-w-full flex-col">
        <div className="h-[900px]" />
        <Select label="City" options={cities} defaultValue="warsaw" container={container} />
        <div className="h-[900px]" />
        <div ref={setContainer} data-testid="container" className="relative" />
      </div>
    );
  },
};
