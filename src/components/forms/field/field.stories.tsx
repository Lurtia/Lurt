import type { Meta, StoryObj } from '@storybook/react-vite';
import { Eye, EyeOff } from 'lucide-react';
import { Fragment, useState } from 'react';

import { Card } from '../../data/card';
import { Divider } from '../../data/divider';
import { Alert } from '../../feedback/alert';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { Radio, RadioGroup } from '../radio';
import { Select } from '../select';
import { Switch } from '../switch';
import { TextField } from '../text-field';
import { Textarea } from '../textarea';
import { Field, type FieldState } from './field';
import { Form } from './form';

const states = ['default', 'invalid', 'valid', 'warning', 'validating'] as const;

const messages: Record<FieldState, { value: string; message: string }> = {
  default: { value: '', message: 'We only use it to sign you in.' },
  invalid: { value: 'anna@lurt', message: 'Enter a valid email address.' },
  valid: { value: 'anna@lurt.dev', message: 'This address is available.' },
  warning: { value: 'anna@gmail.com', message: 'This address is outside your workspace.' },
  validating: { value: 'anna@lurt.dev', message: 'Checking availability…' },
};

const meta = {
  title: 'Forms/Field',
  component: Field,
  args: {
    label: 'Email',
    description: 'Your work address.',
    message: 'We only use it to sign you in.',
    state: 'default',
    layout: 'vertical',
    required: false,
    optional: false,
    disabled: false,
    children: <TextField size="md" placeholder="you@company.com" />,
  },
  argTypes: {
    label: { control: 'text' },
    description: { control: 'text' },
    message: { control: 'text' },
    state: { control: 'select', options: states },
    layout: { control: 'radio', options: ['vertical', 'horizontal'] },
    required: { control: 'boolean' },
    optional: { control: 'boolean' },
    disabled: { control: 'boolean' },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-full max-w-fit rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: ({ layout, ...args }) => (
    <div className={layout === 'horizontal' ? 'w-130 max-w-full' : 'w-70 max-w-full'}>
      <Field {...args} layout={layout} />
    </div>
  ),
};

/** The Figma matrix: each state, vertical and horizontal. */
export const States: Story = {
  render: () => (
    <div className="grid grid-cols-[280px_520px] items-start gap-x-12 gap-y-7">
      {[...states, 'disabled' as const].map((name) => {
        const state = name === 'disabled' ? 'default' : name;
        const disabled = name === 'disabled';
        const { value, message } = disabled
          ? { value: 'anna@lurt.dev', message: 'Set by your administrator.' }
          : messages[state];
        return (
          <Fragment key={name}>
            {(['vertical', 'horizontal'] as const).map((layout) => (
              <div key={layout} data-testid={`${name}-${layout}`}>
                <Field
                  label="Email"
                  description="Your work address."
                  message={message}
                  state={state}
                  layout={layout}
                  disabled={disabled}
                >
                  <TextField size="md" placeholder="you@company.com" defaultValue={value} />
                </Field>
              </div>
            ))}
          </Fragment>
        );
      })}
    </div>
  ),
};

export const AroundAnyControl: Story = {
  render: () => (
    <div className="grid w-full max-w-243 grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] items-start gap-8">
      <Field label="Country" description="Used for invoices.">
        <Select
          size="md"
          defaultValue="pl"
          options={[
            { value: 'pl', label: 'Poland' },
            { value: 'de', label: 'Germany' },
          ]}
        />
      </Field>
      <Field
        label="About"
        optional
        description="Shown on your profile."
        message="120 characters left."
      >
        <Textarea defaultValue="Product designer." />
      </Field>
      <Field label="Seats" description="You can add more later.">
        <TextField size="md" type="number" min={1} defaultValue={8} />
      </Field>
      <Field label="Reports" message="Sent every Monday.">
        <Switch size="md" defaultChecked />
      </Field>
      <Field label="Terms" required>
        <Checkbox size="md" required defaultChecked />
      </Field>
      <Field label="Billing" message="Change it any time.">
        <RadioGroup defaultValue="monthly">
          <Radio size="md" value="monthly" label="Monthly" />
          <Radio size="md" value="yearly" label="Yearly" />
        </RadioGroup>
      </Field>
    </div>
  ),
};

function Password() {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      size="md"
      label="Password"
      helper="At least 8 characters."
      type={shown ? 'text' : 'password'}
      autoComplete="new-password"
      defaultValue="correct-ho"
      trailingIcon={
        <button
          type="button"
          aria-label="Show password"
          aria-pressed={shown}
          className="grid cursor-pointer rounded-full outline-hidden motion-state hover:text-text focus-visible:shadow-focus-accent"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setShown((value) => !value)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      }
    />
  );
}

/** A form is a column of fields with 16px between them. */
export const Forms: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="flex flex-wrap items-start gap-8 p-2">
      <Card className="w-105 max-w-full p-6">
        <Form aria-labelledby="create-account">
          <div className="flex flex-col gap-1">
            <h2 id="create-account" className="text-heading-h4">
              Create your account
            </h2>
            <p className="text-body-md text-text-muted">Free for teams of up to five.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Field label="First name" required className="min-w-32 flex-1">
              <TextField size="md" required defaultValue="Anna" />
            </Field>
            <Field label="Last name" required className="min-w-32 flex-1">
              <TextField size="md" required defaultValue="Kowalska" />
            </Field>
          </div>
          <Field label="Work email" required state="valid" message="This address is available.">
            <TextField size="md" type="email" required defaultValue="anna@lurt.dev" />
          </Field>
          <Password />
          <Checkbox size="md" label="Send me product news" defaultChecked />
          <Button size="md" type="button">
            Create account
          </Button>
        </Form>
      </Card>
      <Card className="w-100 max-w-full p-6">
        <Form aria-label="Team">
          <Alert
            tone="danger"
            title="Check 2 fields"
            message="Email and team size need a change."
          />
          <Field label="Team name">
            <TextField size="md" defaultValue="Design crew" />
          </Field>
          <Field label="Email" state="invalid" message="Enter a valid email address.">
            <TextField size="md" defaultValue="anna@lurt" />
          </Field>
          <Field label="Team size" state="invalid" message="Pick a number from 1 to 500.">
            <TextField size="md" type="number" defaultValue={0} />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="md" variant="ghost">
              Cancel
            </Button>
            <Button size="md">Save</Button>
          </div>
        </Form>
      </Card>
      <Card className="w-145 max-w-full p-6">
        <Form aria-labelledby="workspace">
          <h2 id="workspace" className="text-heading-h4">
            Workspace
          </h2>
          <Field layout="horizontal" label="Name" description="Shown in the sidebar.">
            <TextField size="md" defaultValue="Lurt" />
          </Field>
          <Divider />
          <Field
            layout="horizontal"
            label="Address"
            description="Your public link."
            state="validating"
            message="Checking availability…"
          >
            <TextField size="md" defaultValue="lurt.dev/team" />
          </Field>
          <Divider />
          <Field
            layout="horizontal"
            label="Billing email"
            description="Gets the invoices."
            state="warning"
            message="This address is outside your workspace."
          >
            <TextField size="md" defaultValue="anna@gmail.com" />
          </Field>
          <Divider />
          <Field
            layout="horizontal"
            label="Region"
            description="Set when created."
            message="Set by your administrator."
            disabled
          >
            <TextField size="md" defaultValue="Europe" />
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="md" variant="ghost">
              Discard
            </Button>
            <Button size="md">Save changes</Button>
          </div>
        </Form>
      </Card>
    </div>
  ),
};

/** Native validation, `validate`, errors from a server, submitting and resetting. */
export const InForm: Story = {
  render: function Render() {
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [sent, setSent] = useState('');
    return (
      <Form
        className="w-70 max-w-full"
        errors={errors}
        onFormSubmit={(values) => {
          const taken = values.name === 'lurt';
          setErrors(taken ? { name: 'That name is taken.' } : {});
          setSent(taken ? '' : JSON.stringify(values));
        }}
        onReset={() => {
          setErrors({});
          setSent('');
        }}
      >
        <Field
          name="name"
          label="Team name"
          message="Seen by everyone."
          validate={(value) => (String(value).includes(' ') ? 'Use no spaces.' : null)}
        >
          <TextField size="md" required />
        </Field>
        <Field name="email" label="Email" required>
          <TextField size="md" type="email" required />
        </Field>
        <Field name="about" label="About" optional>
          <Textarea />
        </Field>
        <Field name="terms" label="Terms" required>
          <Checkbox size="md" required />
        </Field>
        <div data-testid="below" className="flex flex-wrap gap-2">
          <Button size="md" type="submit">
            Create
          </Button>
          <Button size="md" type="reset" variant="ghost">
            Reset
          </Button>
        </div>
        <output className="text-body-sm wrap-anywhere text-text">{sent}</output>
      </Form>
    );
  },
};

/** Change the state and the texts; what is below moves smoothly. */
export const Motion: Story = {
  render: function Render() {
    const [state, setState] = useState<FieldState>('default');
    const [message, setMessage] = useState<'none' | 'short' | 'long'>('short');
    const [description, setDescription] = useState(true);
    const [required, setRequired] = useState(false);
    const [optional, setOptional] = useState(false);
    const [disabled, setDisabled] = useState(false);
    const long = `${messages[state].message} Ask an administrator of the workspace if you are not sure which address to use.`;
    return (
      <div className="flex w-70 max-w-full flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {states.map((name) => (
            <Button key={name} variant="outline" onClick={() => setState(name)}>
              {name}
            </Button>
          ))}
          <Button
            variant="outline"
            onClick={() => setMessage((value) => (value === 'none' ? 'short' : 'none'))}
          >
            Toggle message
          </Button>
          <Button
            variant="outline"
            onClick={() => setMessage((value) => (value === 'long' ? 'short' : 'long'))}
          >
            Toggle long message
          </Button>
          <Button variant="outline" onClick={() => setDescription((value) => !value)}>
            Toggle description
          </Button>
          <Button variant="outline" onClick={() => setRequired((value) => !value)}>
            Toggle required
          </Button>
          <Button variant="outline" onClick={() => setOptional((value) => !value)}>
            Toggle optional
          </Button>
          <Button variant="outline" onClick={() => setDisabled((value) => !value)}>
            Toggle disabled
          </Button>
        </div>
        <div data-testid="field">
          <Field
            label="Email"
            description={description ? 'Your work address.' : undefined}
            message={
              message === 'none' ? undefined : message === 'long' ? long : messages[state].message
            }
            state={state}
            required={required}
            optional={optional}
            disabled={disabled}
          >
            <TextField size="md" placeholder="you@company.com" />
          </Field>
        </div>
        <p data-testid="below" className="text-body-sm text-text">
          Text below the field
        </p>
      </div>
    );
  },
};

/** The control is disabled, not the field. One disabled choice does not grey it. */
export const OwnDisabled: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <Field label="Enabled">
        <TextField />
      </Field>
      <Field label="Disabled input">
        <TextField disabled />
      </Field>
      <Field label="Disabled select">
        <Select disabled options={[{ value: 'pl', label: 'Poland' }]} />
      </Field>
      <Field label="One disabled choice">
        <RadioGroup>
          <Radio value="monthly" label="Monthly" />
          <Radio value="yearly" label="Yearly" disabled />
        </RadioGroup>
      </Field>
    </div>
  ),
};

const long =
  'A very long description that has to wrap onto several lines, followed by an unbroken word: ' +
  'Pneumonoultramicroscopicsilicovolcanoconiosis_Pneumonoultramicroscopicsilicovolcanoconiosis';

export const LongContent: Story = {
  render: () => (
    <div className="flex w-130 max-w-full flex-col gap-6">
      {(['vertical', 'horizontal'] as const).map((layout) => (
        <Field
          key={layout}
          layout={layout}
          label={long}
          optional
          description={long}
          message={long}
          state="warning"
        >
          <TextField defaultValue={long} />
        </Field>
      ))}
    </div>
  ),
};

/** No label, description or message: the control needs a name of its own. */
export const Empty: Story = {
  render: () => (
    <Field label="" description="" message="" className="w-70">
      <TextField aria-label="Note" />
    </Field>
  ),
};
