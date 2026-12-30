import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';

import { assignees, labels } from '../../../stories/rich-options';
import { Tag } from '../../data/tag';
import { Modal, ModalClose, ModalContent, ModalTrigger } from '../../overlays/modal';
import { Button } from '../button';
import { Field, Form as FieldForm } from '../field';
import { TextField } from '../text-field';
import { Combobox, type ComboboxProps } from './combobox';

const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled', 'loading'] as const;

const option = (label: string) => ({ value: label, label });

const people = [
  'Anna',
  'Marek',
  'Ola Nowak',
  'Olek Wiśniewski',
  'Jola Zielińska',
  'Kasia Lis',
  'Piotr Kowal',
  'Tomek Wójcik',
].map(option);

const teams = ['Design', 'Frontend', 'Backend', 'Marketing', 'Mobile', 'Research'];

const many = Array.from({ length: 300 }, (_, index) => option(`Person ${index + 1}`));

const invite = {
  createLabel: (text: string) => `Invite “${text}”`,
  createIcon: <UserPlus />,
  emptyMessage: 'No people found',
};

const meta = {
  title: 'Forms/Combobox',
  component: Combobox,
  args: {
    label: 'Team members',
    placeholder: 'Search people…',
    options: people,
  },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    multiple: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

// The args cover both kinds of value; a story renders one of them.
const several = (args: object) => args as ComboboxProps;

/** A field with room under it for the menu. */
function Below({ children }: { children?: React.ReactNode }) {
  return (
    <div data-testid="field" className="w-80 max-w-full">
      {children}
      <p data-testid="below" className="text-body-sm text-text-muted">
        What follows the field.
      </p>
    </div>
  );
}

export const Playground: Story = {
  render: (args) => (
    <Below>
      {/* A new one when `multiple` changes: the value changes its shape. */}
      <Combobox key={String(args.multiple)} {...several(args)} />
    </Below>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-field-control]"],
      // The control shows focus through :has(input:focus).
      focus: ["[data-state-cell='focus'] input"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(7,320px)] gap-x-12 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {states.map((state) => (
        <div key={state} data-state-cell={state}>
          <Combobox
            label="Team members"
            placeholder="Search people…"
            options={people}
            defaultValue={state === 'default' || state === 'error' ? [] : ['Anna', 'Marek']}
            error={state === 'error' ? 'Pick at least one person.' : undefined}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          />
        </div>
      ))}
    </div>
  ),
};

/** The chip is a removable accent `Tag`, 28px high. */
export const ChipStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-slot='tag']"],
      focus: ["[data-state-cell='focus'] button"],
      focusVisible: ["[data-state-cell='focus'] button"],
      focusWithin: ["[data-state-cell='focus'] [data-slot='tag']"],
    },
  },
  render: () => (
    <div data-matrix="" className="flex gap-8">
      {(['default', 'hover', 'focus', 'disabled'] as const).map((state) => (
        <div key={state} data-state-cell={state} className="flex flex-col items-start gap-3">
          <span className="text-body-xs-semibold text-text-muted capitalize">{state}</span>
          <Tag
            tone="accent"
            size="md"
            disabled={state === 'disabled'}
            removable
            removeLabel="Remove"
          >
            Design
          </Tag>
        </div>
      ))}
    </div>
  ),
};

/** Chips wrap to more lines and the radius goes from a pill to 24px. */
export const ManyChips: Story = {
  args: { options: teams.map(option), defaultValue: teams },
  render: (args) => (
    <Below>
      <Combobox {...several(args)} />
    </Below>
  ),
};

/** No match offers to create what was typed. */
/** An avatar or a colour dot before each label, in the chips and before a single pick. */
export const RichOptions: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <Combobox label="Reviewers" options={assignees} defaultValue={['anna', 'marek']} />
      <Combobox label="Labels" options={labels} defaultValue={['bug']} onCreate={() => {}} />
      <Combobox label="Assignee" options={assignees} multiple={false} defaultValue="ola" />
    </div>
  ),
};

export const CreateAction: Story = {
  render: function CreateActionStory(args) {
    const [options, setOptions] = useState(people);
    const [value, setValue] = useState<readonly string[]>([]);
    return (
      <Below>
        <Combobox
          {...several(args)}
          {...invite}
          options={options}
          value={value}
          onValueChange={setValue}
          onCreate={(text) => {
            setOptions((current) => [...current, option(text)]);
            setValue((current) => [...current, text]);
          }}
        />
      </Below>
    );
  },
};

/**
 * Results from a server: the options are already filtered, the old ones stay
 * while the next search loads, and the field shows its loading line.
 */
export const ServerSearch: Story = {
  render: function ServerSearchStory(args) {
    const [text, setText] = useState('');
    const [found, setFound] = useState<typeof people>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      setLoading(true);
      const timer = setTimeout(() => {
        const query = text.trim().toLowerCase();
        setFound(people.filter((person) => person.label.toLowerCase().includes(query)));
        setLoading(false);
      }, 800);
      return () => clearTimeout(timer);
    }, [text]);
    return (
      <Below>
        <Combobox
          {...several(args)}
          options={found}
          filter={null}
          inputValue={text}
          onInputValueChange={setText}
          loading={loading}
        />
      </Below>
    );
  },
};

/** `multiple={false}` picks one, whose label is the text of the input. */
export const Single: Story = {
  render: () => (
    <Below>
      <Combobox
        multiple={false}
        label="Owner"
        placeholder="Search people…"
        options={people}
        defaultValue="Ola Nowak"
      />
    </Below>
  ),
};

export const Groups: Story = {
  args: {
    label: 'Teams',
    placeholder: 'Search teams…',
    options: [
      { label: 'Product', options: ['Design', 'Frontend', 'Backend', 'Mobile'].map(option) },
      { label: 'Company', options: ['Marketing', 'Research'].map(option) },
    ],
  },
  render: (args) => (
    <Below>
      <Combobox {...several(args)} />
    </Below>
  ),
};

/** Hundreds of options scroll inside the menu. */
export const LongList: Story = {
  args: { options: many },
  render: (args) => (
    <Below>
      <Combobox {...several(args)} />
    </Below>
  ),
};

export const LongContent: Story = {
  render: () => {
    const long = 'Aleksandra Konstantynopolitańczykowianeczka-Wiśniewska of the design systems team';
    return (
      <Below>
        <Combobox
          label="A label long enough to run onto a second line of a narrow field"
          helper="Everyone you pick can see the whole project and its history."
          options={[option(long), option('Anna')]}
          defaultValue={[long, 'Anna']}
        />
      </Below>
    );
  },
};

export const NoOptions: Story = {
  args: { options: [], emptyMessage: 'No people found' },
  render: (args) => (
    <Below>
      <Combobox {...several(args)} />
    </Below>
  ),
};

/** The value and the options change from outside. */
export const Controlled: Story = {
  render: function ControlledStory() {
    const [value, setValue] = useState<readonly string[]>(['Anna']);
    const [options, setOptions] = useState(people);
    const [loading, setLoading] = useState(false);
    const toggle = (name: string) =>
      setValue((current) =>
        current.includes(name) ? current.filter((entry) => entry !== name) : [...current, name],
      );
    return (
      <div className="flex w-80 max-w-full flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {['Marek', 'Ola Nowak', 'Jola Zielińska'].map((name) => (
            <Button key={name} variant="secondary" onClick={() => toggle(name)}>
              Toggle {name}
            </Button>
          ))}
          <Button
            variant="secondary"
            onClick={() => setOptions((current) => (current.length > 3 ? people.slice(0, 3) : people))}
          >
            Toggle options
          </Button>
          <Button variant="secondary" onClick={() => setLoading((current) => !current)}>
            Toggle loading
          </Button>
        </div>
        <div data-testid="field">
          <Combobox
            label="Team members"
            placeholder="Search people…"
            options={options}
            value={value}
            onValueChange={setValue}
            loading={loading}
          />
          <p data-testid="below" className="text-body-sm text-text-muted">
            Picked: {value.join(', ') || 'nobody'}
          </p>
        </div>
      </div>
    );
  },
};

/** Submits one value for each pick, asks for at least one and resets. */
export const InForm: Story = {
  render: function InFormStory() {
    const [sent, setSent] = useState<string>();
    return (
      <Form
        className="flex w-80 max-w-full flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSent(
            JSON.stringify({ members: data.getAll('members'), owner: data.getAll('owner') }),
          );
        }}
      >
        <Combobox label="Team members" name="members" required options={people} />
        <Combobox multiple={false} label="Owner" name="owner" options={people} />
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </div>
        <output className="text-body-sm text-text-muted">{sent}</output>
      </Form>
    );
  },
};

export const InsideField: Story = {
  render: () => (
    <Below>
      <FieldForm errors={{ members: 'Pick someone from your own team.' }}>
        <Field
          name="members"
          label="Team members"
          description="They can edit the project."
          required
        >
          <Combobox options={people} />
        </Field>
        <TextField label="Project" />
      </FieldForm>
    </Below>
  ),
};

export const InDialog: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={<Button variant="secondary">Share project</Button>} />
      <ModalContent
        title="Share project"
        actions={<ModalClose render={<Button variant="primary">Done</Button>} />}
      >
        <Combobox label="Team members" options={people} />
      </ModalContent>
    </Modal>
  ),
};
