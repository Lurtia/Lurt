import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../button';
import { Field, Form as LurtForm } from '../field';
import { Checkbox } from './checkbox';

const sizes = ['sm', 'md'] as const;
const values = ['off', 'on', 'indeterminate'] as const;
const states = ['default', 'hover', 'focus', 'disabled', 'invalid'] as const;

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  args: { label: 'Checkbox label', size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    description: { control: 'text' },
    disabled: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-fit max-w-full rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] > label"],
      focusVisible: ["[data-state-cell='focus'] [role='checkbox']"],
    },
  },
  render: () => (
    <div className="grid grid-cols-[120px_repeat(5,150px)] items-center gap-x-10 gap-y-6">
      <span />
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        values.flatMap((value) => [
          <span key={`${size}-${value}`} className="text-body-2xs text-text-muted capitalize">
            {size.toUpperCase()} · {value}
          </span>,
          ...states.map((state) => (
            <div key={`${size}-${value}-${state}`} data-state-cell={state} className="flex">
              <Checkbox
                size={size}
                label="Checkbox label"
                defaultChecked={value === 'on'}
                indeterminate={value === 'indeterminate'}
                disabled={state === 'disabled'}
                aria-invalid={state === 'invalid' || undefined}
              />
            </div>
          )),
        ]),
      )}
    </div>
  ),
};

export const Examples: Story = {
  render: function Render() {
    const [email, setEmail] = useState(true);
    const [push, setPush] = useState(false);
    const all = email && push;
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface-raised p-5 shadow-elevation-1">
        <h3 className="text-body-md-semibold">Notifications</h3>
        <Checkbox
          size="md"
          label="Email"
          description="A summary every morning."
          checked={email}
          onCheckedChange={setEmail}
        />
        <Checkbox
          size="md"
          label="Push"
          description="Only for mentions."
          checked={push}
          onCheckedChange={setPush}
        />
        <Checkbox
          size="md"
          label="All channels"
          description="Some channels are on."
          checked={all}
          indeterminate={!all && (email || push)}
          onCheckedChange={(checked) => {
            setEmail(checked);
            setPush(checked);
          }}
        />
      </div>
    );
  },
};

/**
 * The buttons set the value from outside, so every change of the mark can be
 * watched without the pointer on the box.
 */
export const Motion: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<(typeof values)[number]>('off');
    const [disabled, setDisabled] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Checkbox
          {...args}
          label="Watch the mark"
          disabled={disabled}
          checked={value === 'on'}
          indeterminate={value === 'indeterminate'}
          onCheckedChange={(checked) => setValue(checked ? 'on' : 'off')}
        />
        <div className="flex flex-wrap gap-2">
          {values.map((next) => (
            <Button key={next} size="sm" variant="soft" onClick={() => setValue(next)}>
              {`Set ${next}`}
            </Button>
          ))}
          <Button size="sm" variant="soft" onClick={() => setDisabled(!disabled)}>
            Toggle disabled
          </Button>
        </div>
      </div>
    );
  },
};

/** Invalid as the field around it is, or by `aria-invalid`, and back again. */
export const Invalid: Story = {
  render: function Render(args) {
    const [invalid, setInvalid] = useState(false);
    const [checked, setChecked] = useState(false);
    return (
      <div className="flex w-72 max-w-full flex-col items-start gap-4">
        <Field
          status={invalid ? 'invalid' : 'default'}
          {...(invalid && { message: 'Accept the terms to go on.' })}
        >
          <Checkbox
            {...args}
            label="I accept the terms"
            checked={checked}
            onCheckedChange={setChecked}
          />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" variant="soft" onClick={() => setInvalid((on) => !on)}>
            Toggle invalid
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setChecked((on) => !on)}>
            Flip
          </Button>
        </div>
      </div>
    );
  },
};

/** A required box of a Lurt `Form` turns invalid when it is sent without it. */
export const Required: Story = {
  render: () => (
    <LurtForm className="flex w-72 max-w-full flex-col items-start gap-4">
      <Field name="terms">
        <Checkbox label="I accept the terms" required />
      </Field>
      <Button type="submit" size="sm">
        Send
      </Button>
    </LurtForm>
  ),
};

/** A disabled `<fieldset>` disables the boxes in it, as it does native ones. */
export const Fieldset: Story = {
  render: function Render() {
    const [disabled, setDisabled] = useState(true);
    return (
      <div className="flex flex-col items-start gap-4">
        <fieldset disabled={disabled} className="flex flex-col items-start gap-4">
          <legend className="mb-3 text-body-md-semibold">Notifications</legend>
          <Checkbox size="md" label="Email" description="A summary every morning." defaultChecked />
          <Checkbox size="md" label="Push" />
        </fieldset>
        <Button size="sm" variant="soft" onClick={() => setDisabled(!disabled)}>
          {disabled ? 'Enable' : 'Disable'}
        </Button>
      </div>
    );
  },
};

/** A description that comes, changes and goes, and what is below follows it. */
export const ChangingText: Story = {
  render: function Render() {
    const texts = [undefined, 'Only for mentions.', 'Every message, in every channel you follow.'];
    const [step, setStep] = useState(0);
    return (
      <div className="flex max-w-60 flex-col items-start gap-4">
        <Checkbox size="md" label="Push" description={texts[step]} />
        <Button size="sm" variant="soft" onClick={() => setStep((step + 1) % texts.length)}>
          Next text
        </Button>
      </div>
    );
  },
};

/** Named by a `<label>` of your own, with a description and no `label`. */
export const OwnLabel: Story = {
  render: () => (
    <div className="flex items-center gap-2.5">
      <label htmlFor="own-label" className="text-label-md">
        Accept the terms
      </label>
      <Checkbox id="own-label" description="Version 2, changed in May." />
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-80 flex-col items-start gap-4">
      <Checkbox
        size="md"
        label="Email me a summary of everything that happened in every project I follow, every morning"
        description="It lists new comments, changed files and finished tasks, grouped by project and by the person who made the change."
      />
      <Checkbox
        size="md"
        label="Donaudampfschifffahrtsgesellschaftskapitaensmuetzenbandhalterung"
      />
      <Checkbox
        size="md"
        label="Webhook"
        description="https://example.com/hooks/0123456789012345678901234567890123456789"
      />
    </div>
  ),
};

/** No text: the control is named with `aria-label`, or described alone. */
export const WithoutText: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      <Checkbox aria-label="Select row" />
      <Checkbox aria-label="Select row" size="md" defaultChecked />
      <Checkbox aria-label="Select all rows" size="md" indeterminate />
    </div>
  ),
};

export const Form: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    return (
      <form
        className="flex flex-col items-start gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
        }}
        onReset={() => setSent('')}
      >
        <Checkbox label="I accept the terms" name="terms" required />
        <Checkbox label="Send me the newsletter" name="news" defaultChecked />
        <div className="flex gap-2">
          <Button size="sm" type="submit">
            Send
          </Button>
          <Button size="sm" type="reset" variant="soft">
            Reset
          </Button>
        </div>
        <output className="text-body-xs text-text-muted">{sent}</output>
      </form>
    );
  },
};
