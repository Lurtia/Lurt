import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';

import { Button } from '../button';
import { Textarea } from './textarea';

const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled', 'loading'] as const;

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  args: { label: 'Label', helper: 'Helper text', placeholder: 'Placeholder' },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-fit rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70">
      <Textarea {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] textarea"],
      focus: ["[data-state-cell='focus'] textarea"],
    },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(7,280px)] gap-x-5 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {states.map((state) => (
        <div key={state} data-state-cell={state}>
          <Textarea
            label="Label"
            placeholder="Placeholder"
            helper="Helper text"
            defaultValue={
              state === 'focus' || state === 'filled' || state === 'loading'
                ? 'Lurt'
                : state === 'error'
                  ? 'Wrong value'
                  : ''
            }
            error={state === 'error' ? 'This field is required.' : undefined}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          />
        </div>
      ))}
    </div>
  ),
};

const long =
  'A very long description that has to wrap onto several lines, followed by an unbroken word: ' +
  'Pneumonoultramicroscopicsilicovolcanoconiosis_Pneumonoultramicroscopicsilicovolcanoconiosis';

export const LongContent: Story = {
  render: () => (
    <div className="flex w-full max-w-70 flex-col gap-6">
      <Textarea label={long} helper={long} defaultValue={Array(8).fill(long).join('\n')} />
      <Textarea label="Placeholder" placeholder={long} error={long} rows={6} />
    </div>
  ),
};

/** No label, helper or placeholder: the textarea needs a name of its own. */
export const Empty: Story = {
  render: () => (
    <div className="w-70">
      <Textarea aria-label="Note" />
    </div>
  ),
};

/** Toggle the message and the disabled state; the text below moves smoothly. */
export const Motion: Story = {
  render: function Render() {
    const [error, setError] = useState<'none' | 'short' | 'long' | 'keep'>('none');
    const [helper, setHelper] = useState(true);
    const [disabled, setDisabled] = useState(false);
    const toggle = (next: typeof error) => () =>
      setError((current) => (current === next ? 'none' : next));
    return (
      <div className="flex w-70 flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={toggle('short')}>
            Toggle error
          </Button>
          <Button variant="outline" onClick={toggle('long')}>
            Toggle long error
          </Button>
          <Button variant="outline" onClick={toggle('keep')}>
            Toggle invalid
          </Button>
          <Button variant="outline" onClick={() => setHelper((value) => !value)}>
            Toggle helper
          </Button>
          <Button variant="outline" onClick={() => setDisabled((value) => !value)}>
            Toggle disabled
          </Button>
        </div>
        <div data-testid="field">
          <Textarea
            label="Label"
            placeholder="Placeholder"
            helper={helper ? 'Helper text' : undefined}
            error={
              error === 'keep' ? true : error === 'short' ? 'This field is required.' : undefined
            }
            {...(error === 'long' && {
              error: 'This description is too short. Say what changed, why, and who it affects.',
            })}
            disabled={disabled}
          />
        </div>
        <p data-testid="below" className="text-body-sm text-text">
          Text below the field
        </p>
      </div>
    );
  },
};

/** Native validation, a message from the server, submitting and resetting. */
export const InForm: Story = {
  render: function Render() {
    const [sent, setSent] = useState<string>();
    const [serverError, setServerError] = useState(false);
    return (
      <Form
        className="flex w-70 flex-col gap-4"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get('note')));
        }}
      >
        <div data-testid="field">
          <Textarea
            label="Note"
            name="note"
            required
            minLength={5}
            helper="Say what changed."
            error={serverError ? 'That note already exists.' : undefined}
          />
        </div>
        <div data-testid="below" className="flex flex-wrap gap-2">
          <Button type="submit">Send</Button>
          <Button type="reset" variant="outline">
            Reset
          </Button>
          <Button variant="outline" onClick={() => setServerError((value) => !value)}>
            Toggle server error
          </Button>
        </div>
        <output className="text-body-sm text-text">{sent}</output>
      </Form>
    );
  },
};
