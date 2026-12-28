import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail } from 'lucide-react';
import { useId, useState } from 'react';

import { Presence } from '../../../lib/presence';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { TextField } from '../text-field';
import { PasswordInput } from './password-input';
import { PasswordRequirement, PasswordRequirements } from './password-requirement';
import { PasswordStrength, type PasswordStrengthLevel } from './password-strength';

const sizes = ['sm', 'md', 'lg'] as const;
const states = [
  'default',
  'hover',
  'focus',
  'filled',
  'revealed',
  'error',
  'disabled',
  'loading',
] as const;
const levels = ['empty', 'weak', 'fair', 'good', 'strong'] as const;

// Enough to show the parts at work; judging a password is the application's job.
const rules = [
  { label: 'At least 8 characters', met: (value: string) => value.length >= 8 },
  { label: 'A number', met: (value: string) => /\d/.test(value) },
  { label: 'An upper case letter', met: (value: string) => /\p{Lu}/u.test(value) },
  { label: 'A symbol', met: (value: string) => /[^\p{L}\p{N}]/u.test(value) },
];

function levelOf(value: string): PasswordStrengthLevel {
  if (!value) return 'empty';
  const met = rules.filter((rule) => rule.met(value)).length;
  return levels[Math.max(1, met)]!;
}

const meta = {
  title: 'Forms/PasswordInput',
  component: PasswordInput,
  args: {
    label: 'Password',
    helper: 'At least 8 characters.',
    placeholder: 'Enter a password',
    size: 'sm',
    lockIcon: true,
  },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    lockIcon: { control: 'boolean' },
    revealed: { control: 'boolean' },
    revealLabel: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70 max-w-full">
      <PasswordInput {...args} />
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
    <div data-matrix="" className="grid grid-cols-[repeat(3,280px)] gap-x-12 gap-y-8">
      {sizes.map((size) => (
        <span key={size} className="text-body-xs-semibold text-text-muted uppercase">
          {size}
        </span>
      ))}
      {states.flatMap((state) =>
        sizes.map((size) => (
          <div key={`${size}-${state}`} data-state-cell={state}>
            <PasswordInput
              size={size}
              label="Password"
              placeholder="Enter a password"
              helper="At least 8 characters."
              autoComplete="off"
              defaultValue={
                state === 'default' || state === 'hover'
                  ? ''
                  : state === 'revealed'
                    ? 'Tr4il-mix-92'
                    : 'correct-ho'
              }
              defaultRevealed={state === 'revealed'}
              error={state === 'error' ? 'That password is not correct.' : undefined}
              disabled={state === 'disabled'}
              loading={state === 'loading'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

export const Strength: Story = {
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(5,200px)] gap-x-8 gap-y-3">
      {levels.map((level) => (
        <span key={level} className="text-body-xs-semibold text-text-muted capitalize">
          {level}
        </span>
      ))}
      {levels.map((level) => (
        <PasswordStrength key={level} level={level} />
      ))}
    </div>
  ),
};

export const Requirements: Story = {
  render: () => (
    <div className="flex flex-wrap gap-8">
      <PasswordRequirements className="w-auto">
        <PasswordRequirement>At least 8 characters</PasswordRequirement>
      </PasswordRequirements>
      <PasswordRequirements className="w-auto">
        <PasswordRequirement met>At least 8 characters</PasswordRequirement>
      </PasswordRequirements>
    </div>
  ),
};

/** A password being made, with the meter and the rules tied to its field. */
function NewPassword({ label = 'Password' }: { label?: string }) {
  const [value, setValue] = useState('');
  const strength = useId();
  const list = useId();

  return (
    <div className="flex flex-col gap-3">
      <PasswordInput
        size="md"
        label={label}
        name="password"
        autoComplete="new-password"
        value={value}
        onValueChange={setValue}
        aria-describedby={`${strength} ${list}`}
      />
      <PasswordStrength id={strength} level={levelOf(value)} />
      <PasswordRequirements id={list}>
        {rules.map((rule) => (
          <PasswordRequirement key={rule.label} met={rule.met(value)}>
            {rule.label}
          </PasswordRequirement>
        ))}
      </PasswordRequirements>
    </div>
  );
}

const card =
  'flex w-90 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1';

function Head({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-heading-h4 text-text">{title}</h2>
      <p className="text-body-sm text-text-muted">{text}</p>
    </div>
  );
}

export const Examples: Story = {
  render: () => (
    <div data-matrix="" className="flex flex-wrap items-start gap-8">
      <Form className={card} onSubmit={(event) => event.preventDefault()}>
        <Head title="Create your account" text="Free for up to five people." />
        <TextField
          size="md"
          label="Work email"
          type="email"
          name="email"
          leadingIcon={<Mail />}
          placeholder="you@example.com"
        />
        <NewPassword />
        <Button size="md" type="submit">
          Create account
        </Button>
      </Form>
      <Form className={card} onSubmit={(event) => event.preventDefault()}>
        <Head title="Change password" text="You will stay signed in on this device." />
        <PasswordInput
          size="md"
          label="Current password"
          defaultValue="correct-ho"
          error="That password is not correct."
        />
        <div className="flex flex-col gap-2">
          <PasswordInput
            size="md"
            label="New password"
            autoComplete="new-password"
            defaultValue="Tr4il-mix-92"
            defaultRevealed
          />
          <PasswordStrength level="strong" />
        </div>
        <PasswordInput
          size="md"
          label="Repeat new password"
          autoComplete="new-password"
          defaultValue="correct-ho"
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="md" variant="ghost" type="reset">
            Cancel
          </Button>
          <Button size="md" type="submit">
            Save password
          </Button>
        </div>
      </Form>
      <Form className={card} onSubmit={(event) => event.preventDefault()}>
        <Head title="Welcome back" text="Sign in to Acme Studio." />
        <TextField size="lg" label="Email" type="email" name="email" />
        <PasswordInput size="lg" label="Password" name="password" lockIcon={false} />
        <Checkbox label="Remember me" />
        <Button size="lg" type="submit">
          Sign in
        </Button>
      </Form>
    </div>
  ),
};

/** A submit hides the password again, and a reset brings back how it began. */
export const InForm: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    return (
      <Form
        className="flex w-70 max-w-full flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get('password')));
        }}
      >
        <PasswordInput
          size="md"
          label="Password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <div className="flex flex-wrap gap-2">
          <Button size="md" type="submit">
            Save
          </Button>
          <Button size="md" variant="secondary" type="reset">
            Reset
          </Button>
        </div>
        <output className="text-body-sm text-text">{sent && `Sent ${sent.length}`}</output>
      </Form>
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
      <PasswordInput
        label={long}
        helper={long}
        defaultValue={long}
        revealLabel={long}
        defaultRevealed
      />
      <PasswordStrength level="fair">{long}</PasswordStrength>
      <PasswordStrength level="weak">{unbroken}</PasswordStrength>
      <PasswordRequirements>
        <PasswordRequirement met>{long}</PasswordRequirement>
        <PasswordRequirement>{unbroken}</PasswordRequirement>
      </PasswordRequirements>
    </div>
  ),
};

/** Without its optional parts: only the control, bars without words, a list without rules. */
export const Empty: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <PasswordInput aria-label="Password" lockIcon={false} />
      <PasswordStrength>{''}</PasswordStrength>
      <PasswordRequirements />
    </div>
  ),
};

/** Every part that can appear, leave or change state, each behind its own switch. */
export const Motion: Story = {
  render: function Render() {
    const [on, setOn] = useState({
      revealed: false,
      error: false,
      disabled: false,
      lock: true,
      met: false,
      longRule: false,
      extraRule: false,
      longAdvice: false,
      noAdvice: false,
    });
    const [level, setLevel] = useState(0);
    const toggles = {
      revealed: 'Toggle revealed',
      error: 'Toggle error',
      disabled: 'Toggle disabled',
      lock: 'Toggle lock',
      met: 'Toggle met',
      longRule: 'Toggle long rule',
      extraRule: 'Toggle extra rule',
      longAdvice: 'Toggle long advice',
      noAdvice: 'Toggle no advice',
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
          <Button variant="secondary" onClick={() => setLevel((now) => (now + 1) % levels.length)}>
            Next level
          </Button>
          <Button variant="secondary" onClick={() => setLevel((now) => (now ? now - 1 : 0))}>
            Previous level
          </Button>
        </div>
        <div data-testid="field" className="flex flex-col gap-3">
          <PasswordInput
            size="md"
            label="Password"
            helper="At least 8 characters."
            defaultValue="Tr4il-mix-92"
            autoComplete="off"
            revealed={on.revealed}
            onRevealedChange={(revealed) => setOn((now) => ({ ...now, revealed }))}
            error={on.error ? 'That password is not correct.' : undefined}
            disabled={on.disabled}
            lockIcon={on.lock}
          />
          <PasswordStrength level={levels[level]!}>
            {on.noAdvice
              ? ''
              : on.longAdvice
                ? 'This one is on every list of passwords that were stolen, so think of another.'
                : undefined}
          </PasswordStrength>
          <PasswordRequirements>
            <PasswordRequirement met={on.met}>
              {on.longRule
                ? 'At least 8 characters, and none of the words of your name or your address'
                : 'At least 8 characters'}
            </PasswordRequirement>
            <Presence present={on.extraRule}>
              <PasswordRequirement>Not used here before</PasswordRequirement>
            </Presence>
            <PasswordRequirement met={on.met}>A number</PasswordRequirement>
          </PasswordRequirements>
        </div>
        <p data-testid="below" className="text-body-sm text-text">
          What follows the field
        </p>
      </div>
    );
  },
};
