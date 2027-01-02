import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Send } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../button';
import { Field, Form as FieldForm } from '../field';
import { TextField } from '../text-field';
import { TagsInput } from './tags-input';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled', 'loading'] as const;

const topics = ['Design', 'Research', 'Mobile'];
const many = [...topics, 'Accessibility', 'Onboarding', 'Web'];
const subjects = [
  'Accessibility',
  'Accounts',
  'Activity',
  'Analytics',
  'Design',
  'Research',
  'Roadmap',
];
const addresses = ['anna', 'marek', 'julia', 'piotr', 'olga', 'tomek'].map(
  (name) => `${name}@lurt.dev`,
);

const meta = {
  title: 'Forms/TagsInput',
  component: TagsInput,
  args: { label: 'Topics', helper: 'Press Enter to add a tag.', size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    readOnly: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TagsInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div data-testid="field" className="w-80 max-w-full">
      <TagsInput {...args} />
      <p data-testid="below" className="text-body-sm text-text-muted">
        What follows the field.
      </p>
    </div>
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
    <div data-matrix="" className="grid grid-cols-[repeat(7,320px)] gap-x-5 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        states.map((state) => (
          <div key={`${size}-${state}`} data-state-cell={state}>
            <TagsInput
              size={size}
              label="Topics"
              helper="Press Enter to add a tag."
              defaultValue={
                state === 'default' || state === 'hover'
                  ? []
                  : state === 'focus' || state === 'loading'
                    ? topics.slice(0, 2)
                    : topics
              }
              defaultInputValue={state === 'loading' ? 'Prod' : ''}
              loading={state === 'loading'}
              error={state === 'error' ? 'Add at most five tags.' : undefined}
              disabled={state === 'disabled'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

export const Wrapped: Story = {
  parameters: { pseudo: { focus: ["[data-state-cell='focus'] input"] } },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(5,320px)] gap-x-6">
      {(['default', 'focus', 'error', 'disabled', 'loading'] as const).map((state) => (
        <div key={state} data-state-cell={state}>
          <TagsInput
            size="md"
            label="Topics"
            helper="Press Enter to add a tag."
            defaultValue={many}
            error={state === 'error' ? 'Add at most five tags.' : undefined}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          />
        </div>
      ))}
    </div>
  ),
};

export const Suggestions: Story = {
  render: () => (
    <div data-testid="field" className="h-96 w-78 max-w-full">
      <TagsInput
        size="md"
        label="Topics"
        defaultValue={['Design', 'Research']}
        suggestions={subjects}
      />
    </div>
  ),
};

function FilterRules() {
  return (
    <div className="flex w-90 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
      <h4 className="text-heading-h4 text-text">Filter rules</h4>
      <TagsInput
        size="md"
        label="Blocked words"
        helper="Press Enter to add a tag."
        error="“spam” is already on the list."
        defaultValue={['spam', 'casino', 'crypto']}
      />
      <TagsInput size="lg" label="Allowed domains" helper="For example lurt.dev" />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="md">
          Cancel
        </Button>
        <Button size="md">Save rules</Button>
      </div>
    </div>
  );
}

export const Examples: Story = {
  render: () => (
    <div className="flex max-w-full flex-wrap items-start gap-8">
      <div className="flex w-90 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
        <h4 className="text-heading-h4 text-text">Publish article</h4>
        <TextField size="md" label="Title" defaultValue="Designing calm dashboards" />
        <TagsInput
          size="md"
          label="Topics"
          defaultValue={['Design', 'Research']}
          suggestions={subjects}
        />
      </div>
      <div className="flex w-100 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
        <div className="flex flex-col gap-1">
          <h4 className="text-heading-h4 text-text">Invite your team</h4>
          <p className="text-body-sm text-text-muted">Paste several addresses at once.</p>
        </div>
        <TagsInput
          size="md"
          label="Email addresses"
          inputMode="email"
          defaultValue={addresses}
          validate={(tag) => (tag.includes('@') ? null : `“${tag}” is not an address.`)}
        />
        <Button size="md" leadingIcon={<Send />}>
          Send invites
        </Button>
      </div>
      <FilterRules />
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <TagsInput
        label="Very long tags"
        defaultValue={[
          'A tag whose text is far too long to fit on one line of this field',
          'Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalter',
          'Web',
        ]}
      />
      <TagsInput
        size="md"
        label="Hundreds of tags"
        defaultValue={Array.from({ length: 120 }, (_, index) => `Tag ${index + 1}`)}
      />
      <TagsInput
        label="A long placeholder"
        placeholder="Type the name of a topic and then press Enter to add it to the list"
      />
    </div>
  ),
};

/** Changes from outside the field, to watch it move. */
function MotionDemo() {
  const [tags, setTags] = useState(['Design', 'Research']);
  const toggle = (tag: string) => () =>
    setTags((all) => (all.includes(tag) ? all.filter((other) => other !== tag) : [...all, tag]));
  return (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <div data-testid="field">
        <TagsInput
          size="md"
          label="Topics"
          helper="Press Enter to add a tag."
          value={tags}
          onValueChange={setTags}
          validate={(tag, all) => (all.length >= 8 ? `No room for “${tag}”.` : null)}
        />
      </div>
      <p data-testid="below" className="text-body-sm text-text-muted">
        What follows the field.
      </p>
      <div className="flex flex-wrap gap-2">
        {['Mobile', 'Accessibility', 'Onboarding', 'Web', 'Design'].map((tag) => (
          <Button key={tag} variant="ghost" onClick={toggle(tag)}>
            Toggle {tag}
          </Button>
        ))}
        <Button variant="ghost" onClick={() => setTags([])}>
          Clear
        </Button>
        <Button variant="ghost" onClick={() => setTags(many)}>
          Fill
        </Button>
      </div>
    </div>
  );
}

export const Motion: Story = { render: () => <MotionDemo /> };

function FormDemo() {
  const [sent, setSent] = useState('');
  return (
    <Form
      className="flex w-80 max-w-full flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll('topics').join(', ') || 'nothing');
      }}
    >
      <TagsInput label="Topics" name="topics" required helper="At least one." />
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="reset" variant="ghost">
          Reset
        </Button>
      </div>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </Form>
  );
}

export const InForm: Story = { render: () => <FormDemo /> };

function FieldDemo() {
  const [off, setOff] = useState(false);
  const [sent, setSent] = useState('');
  return (
    <FieldForm
      className="w-80 max-w-full"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll('topics').join(', '));
      }}
    >
      <Field
        label="Topics"
        name="topics"
        description="What the article is about."
        message="Press Enter to add a tag."
        disabled={off}
      >
        <TagsInput defaultValue={['Design', 'Research']} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button variant="ghost" onClick={() => setOff((was) => !was)}>
          Disable
        </Button>
      </div>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </FieldForm>
  );
}

export const InAField: Story = { render: () => <FieldDemo /> };
