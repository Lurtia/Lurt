import type { Meta, StoryObj } from '@storybook/react-vite';
import { Search } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../button';
import { InputAddon, InputAddonIconButton, InputGroup } from '../input-group';
import { PasswordInput } from '../password-input';
import { Select } from '../select';
import { TagsInput } from '../tags-input';
import { TextField } from '../text-field';
import { Textarea } from '../textarea';
import { Field } from './field';

const meta = {
  title: 'Forms/Field loading',
  decorators: [
    (Story) => (
      <div className="w-full max-w-fit rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['resting', 'focused', 'error'] as const;
const reply = 'Paging through every reply,\njotting down the open points\nand typing up a summary';

/** The "Loading line" section of the Figma page: the line stays put in every state. */
export const States: Story = {
  parameters: {
    pseudo: {
      focus: ["[data-state-cell='focused'] input", "[data-state-cell='focused'] textarea"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid w-max grid-cols-[repeat(3,280px)] gap-x-5 gap-y-5">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}, loading
        </span>
      ))}
      {sizes.flatMap((size) =>
        states.map((state) => (
          <div key={`${size}-${state}`} data-state-cell={state} data-testid={`${size}-${state}`}>
            <TextField
              size={size}
              aria-label="Query"
              defaultValue="Typing query"
              error={state === 'error' || undefined}
              loading
              loadingLabel=""
            />
          </div>
        )),
      )}
      {states.map((state) => (
        <div key={state} data-state-cell={state} data-testid={`textarea-${state}`}>
          <Textarea
            aria-label="Summary"
            defaultValue={reply}
            error={state === 'error' || undefined}
            loading
            loadingLabel=""
          />
        </div>
      ))}
    </div>
  ),
};

const cities = [
  { value: 'berlin', label: 'Berlin' },
  { value: 'lisbon', label: 'Lisbon' },
  { value: 'warsaw', label: 'Warsaw' },
];

const long = Array.from({ length: 12 }, (_, index) => `Line ${index + 1} of a long note`).join(
  '\n',
);

function ToggleDemo() {
  const [loading, setLoading] = useState(false);
  const [leading, setLeading] = useState(true);
  const toggle = () => setLoading((value) => !value);
  return (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {/* Keeps the focus in the field it is pressed from. */}
        <Button variant="outline" onMouseDown={(event) => event.preventDefault()} onClick={toggle}>
          Toggle loading
        </Button>
        <Button variant="outline" onClick={() => setLeading((value) => !value)}>
          Toggle prefix
        </Button>
      </div>
      <div data-testid="text">
        <TextField
          size="md"
          label="Search"
          leadingIcon={<Search />}
          defaultValue="brand"
          loading={loading}
        />
      </div>
      <div data-testid="password">
        <PasswordInput size="sm" label="Password" defaultValue="correct-ho" loading={loading} />
      </div>
      <div data-testid="textarea">
        <Textarea label="Note" defaultValue={long} loading={loading} />
      </div>
      <div data-testid="select">
        <Select
          size="lg"
          label="City"
          options={cities}
          defaultValue="berlin"
          searchable
          loading={loading}
        />
      </div>
      <div data-testid="tags">
        <TagsInput
          size="md"
          label="Topics"
          defaultValue={['Design', 'Research']}
          loading={loading}
        />
      </div>
      <div data-testid="wrapped">
        <TagsInput
          size="md"
          label="Teams"
          defaultValue={['Design', 'Research', 'Mobile', 'Accessibility', 'Onboarding', 'Web']}
          loading={loading}
        />
      </div>
      <div data-testid="group">
        <InputGroup
          size="md"
          label="Website"
          defaultValue="lurt.dev"
          leadingAddon={leading ? <InputAddon>https://</InputAddon> : null}
          trailingAddon={
            <InputAddonIconButton aria-label="Search">
              <Search />
            </InputAddonIconButton>
          }
          loading={loading}
        />
      </div>
      <div data-testid="validating">
        <Field
          label="Email"
          status={loading ? 'validating' : 'default'}
          message={loading ? 'Checking availability…' : 'We only use it to sign you in.'}
        >
          <TextField size="md" defaultValue="anna@lurt.dev" />
        </Field>
      </div>
    </div>
  );
}

/** Loading starts and stops in every field at once; nothing moves or resizes. */
export const Toggle: Story = { render: () => <ToggleDemo /> };
