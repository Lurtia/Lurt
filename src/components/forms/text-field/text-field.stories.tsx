import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, CircleCheck, Eye, EyeOff, Search, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../button';
import { TextField } from './text-field';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled', 'loading'] as const;

const meta = {
  title: 'Forms/TextField',
  component: TextField,
  args: { label: 'Label', helper: 'Helper text', placeholder: 'Placeholder', size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    leadingIcon: { control: false },
    trailingIcon: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70 max-w-full">
      <TextField {...args} />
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
    <div data-matrix="" className="grid grid-cols-[repeat(7,280px)] gap-x-5 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        states.map((state) => (
          <div key={`${size}-${state}`} data-state-cell={state}>
            <TextField
              size={size}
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
        )),
      )}
    </div>
  ),
};

export const Examples: Story = {
  render: function Render() {
    const [shown, setShown] = useState(false);
    const [query, setQuery] = useState('');
    return (
      <div className="flex flex-wrap items-start gap-5">
        <div className="w-70">
          <TextField size="md" label="Email" type="email" placeholder="Placeholder" />
        </div>
        <div className="w-70">
          <TextField
            size="md"
            label="Password"
            helper="Helper text"
            type={shown ? 'text' : 'password'}
            defaultValue="Lurt"
            trailingIcon={
              <button
                type="button"
                aria-label="Show password"
                aria-pressed={shown}
                className="grid cursor-pointer rounded-full outline-hidden motion-state *:col-start-1 *:row-start-1 hover:text-text focus-visible:shadow-focus-accent"
                // Keeps the caret in the field.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShown((value) => !value)}
              >
                <span className="motion-swap" data-inactive={shown || undefined}>
                  <Eye />
                </span>
                <span className="motion-swap" data-inactive={!shown || undefined}>
                  <EyeOff />
                </span>
              </button>
            }
          />
        </div>
        <div className="w-70">
          <TextField
            size="md"
            label="Search"
            placeholder="Placeholder"
            leadingIcon={<Search />}
            value={query}
            onValueChange={setQuery}
            trailingIcon={
              query ? (
                <button
                  type="button"
                  aria-label="Clear"
                  className="grid cursor-pointer rounded-full outline-hidden motion-state hover:text-text focus-visible:shadow-focus-accent"
                  onClick={() => setQuery('')}
                >
                  <X />
                </button>
              ) : null
            }
          />
        </div>
      </div>
    );
  },
};

/** The helper text and the error cross-fade, and the height follows. */
export const Validation: Story = {
  render: function Render() {
    const [value, setValue] = useState('');
    const [touched, setTouched] = useState(false);
    const error =
      touched && !value.includes('@')
        ? value
          ? 'Enter an address with an @, such as name@example.com.'
          : 'This field is required.'
        : undefined;
    return (
      <div className="flex w-70 flex-col gap-4">
        <TextField
          size="md"
          label="Email"
          error={error}
          value={value}
          onValueChange={setValue}
          onBlur={() => setTouched(true)}
          placeholder="Leave it empty, then tab away"
        />
        <TextField size="md" label="Name" helper="As it appears on your card." />
      </div>
    );
  },
};

/**
 * Inside a Base UI `Form`, the browser's message takes the helper text's place,
 * and an `error` of your own takes over from it.
 */
export const NativeValidation: Story = {
  render: function Render() {
    const [refused, setRefused] = useState(false);
    return (
      <Form
        className="flex w-70 flex-col items-start gap-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <TextField
          size="md"
          label="Email"
          name="email"
          type="email"
          helper="We reply here."
          required
          error={refused ? 'The server refused this address.' : undefined}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="md" type="submit">
            Send
          </Button>
          <Button size="md" variant="secondary" onClick={() => setRefused((value) => !value)}>
            Toggle server error
          </Button>
        </div>
      </Form>
    );
  },
};

/** A button in the trailing slot gives way to a mark, which hands focus to the input. */
export const Applied: Story = {
  render: function Render() {
    const [applied, setApplied] = useState(false);
    return (
      <div className="w-70 max-w-full">
        <TextField
          size="md"
          label="Discount code"
          helper={applied ? 'The code is applied.' : 'Press the tick to apply it.'}
          defaultValue="SPRING"
          onValueChange={() => setApplied(false)}
          trailingIcon={
            applied ? (
              <CircleCheck />
            ) : (
              <button
                type="button"
                aria-label="Apply"
                className="grid cursor-pointer rounded-full outline-hidden motion-state hover:text-text focus-visible:shadow-focus-accent"
                onClick={() => setApplied(true)}
              >
                <Check />
              </button>
            )
          }
        />
      </div>
    );
  },
};

const long =
  'A label that goes on and on, far past the width of its field, so that it has to wrap onto several lines';
const unbroken = 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch_0123456789';

/** Long sentences wrap, a word too long for the line breaks, and a long value scrolls. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <TextField label={long} helper={long} defaultValue={long} />
      <TextField label={unbroken} helper={unbroken} placeholder={unbroken} />
      <TextField
        label={unbroken}
        error={unbroken}
        defaultValue={unbroken}
        leadingIcon={<Search />}
        trailingIcon={<X />}
      />
    </div>
  ),
};

/** Without its optional parts, or with empty strings for them, it is only the control. */
export const Empty: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <TextField aria-label="Name" />
      <TextField aria-label="Nickname" label="" helper="" error="" placeholder="" />
    </div>
  ),
};

/** Every part that can appear, leave or change state, each behind its own switch. */
export const Motion: Story = {
  render: function Render() {
    const [on, setOn] = useState({
      error: false,
      longError: false,
      invalid: false,
      helper: true,
      icons: false,
      otherIcon: false,
      otherHelper: false,
      disabled: false,
    });
    const error = on.longError
      ? 'This address is already taken by another account. Try signing in instead.'
      : on.error
        ? 'This field is required.'
        : on.invalid;
    const toggles = {
      error: 'Toggle error',
      longError: 'Toggle long error',
      invalid: 'Toggle invalid',
      helper: 'Toggle helper',
      icons: 'Toggle icons',
      otherIcon: 'Toggle other icon',
      otherHelper: 'Toggle other helper',
      disabled: 'Toggle disabled',
    } as const;
    return (
      <div className="flex w-70 max-w-full flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(toggles) as (keyof typeof toggles)[]).map((key) => (
            <Button
              key={key}
              variant="secondary"
              aria-pressed={on[key]}
              onClick={() => setOn((now) => ({ ...now, [key]: !now[key] }))}
            >
              {toggles[key]}
            </Button>
          ))}
        </div>
        <div data-testid="field">
          <TextField
            size="md"
            label="Email"
            placeholder="Placeholder"
            helper={
              !on.helper
                ? undefined
                : on.otherHelper
                  ? 'Use the address you read every day, since receipts go there too.'
                  : 'We never share it.'
            }
            error={error}
            disabled={on.disabled}
            leadingIcon={on.icons ? <Search /> : null}
            trailingIcon={!on.icons ? null : on.otherIcon ? <Check /> : <X />}
          />
        </div>
        <p data-testid="below" className="text-body-sm text-text">
          What follows the field
        </p>
      </div>
    );
  },
};
