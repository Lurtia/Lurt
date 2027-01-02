import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../button';
import { Field, Form as FieldForm } from '../field';
import { OtpInput } from './otp-input';

const sizes = ['md', 'lg'] as const;
const states = [
  'empty',
  'filled',
  'focus',
  'error',
  'disabled',
  'loading',
  'loading peak',
] as const;

const meta = {
  title: 'Forms/OtpInput',
  component: OtpInput,
  args: {
    label: 'Verification code',
    helper: 'Enter the 6-digit code.',
    size: 'md',
    length: 6,
  },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    length: { control: { type: 'number', min: 1, max: 10 } },
    groupSize: { control: { type: 'number', min: 0 } },
    validationType: { control: 'select', options: ['numeric', 'alpha', 'alphanumeric'] },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    loading: { control: 'boolean' },
    mask: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 max-sm:p-0">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OtpInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div data-testid="field">
      <OtpInput {...args} />
      <p data-testid="below" className="text-body-sm text-text-muted">
        What follows the field.
      </p>
    </div>
  ),
};

/** Holds the wave `at` so many milliseconds into its loop, as the Figma frames do. */
function Frozen({ at, children }: { at: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // After the frame in which the animations are created.
    const frame = requestAnimationFrame(() => {
      for (const animation of box.current?.getAnimations?.({ subtree: true }) ?? []) {
        if (!('animationName' in animation) || animation.animationName !== 'lurt-otp-wave')
          continue;
        animation.pause();
        animation.currentTime = at;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [at]);
  return <div ref={box}>{children}</div>;
}

/**
 * Shows the caret in a circle that does not have focus, for the matrix, where
 * the pseudo-state addon draws the focus.
 */
function Focused({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const input = box.current?.querySelector('input');
    if (!input) return;
    // The component selects what has focus, which would really focus it.
    input.select = () => {};
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    delete (input as { select?: unknown }).select;
  }, []);
  return <div ref={box}>{children}</div>;
}

export const AllStates: Story = {
  parameters: { pseudo: { focus: ["[data-state-cell='focus'] input"] } },
  render: () => (
    <div className="grid w-max grid-cols-[repeat(7,92px)] justify-items-start gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        states.map((state) => {
          const one = (
            <OtpInput
              size={size}
              length={1}
              aria-label={`${size} ${state}`}
              defaultValue={
                state === 'empty' || state === 'focus' || state === 'disabled' ? '' : '4'
              }
              error={state === 'error' || undefined}
              disabled={state === 'disabled'}
              loading={state.startsWith('loading')}
            />
          );
          return (
            <div key={`${size}-${state}`} data-state-cell={state}>
              {state === 'focus' ? (
                <Focused>{one}</Focused>
              ) : state.startsWith('loading') ? (
                <Frozen at={state === 'loading' ? 240 : 120}>{one}</Frozen>
              ) : (
                one
              )}
            </div>
          );
        }),
      )}
    </div>
  ),
};

export const Filled: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {sizes.map((size) => (
        <div key={size} className="flex flex-col gap-4">
          <OtpInput size={size} label="Empty" />
          <OtpInput size={size} label="Filled" defaultValue="482913" />
          <OtpInput
            size={size}
            label="Wrong"
            defaultValue="482913"
            error="That code is wrong or has expired."
          />
          <OtpInput size={size} label="Disabled" disabled />
          <OtpInput size={size} label="Disabled with a code" defaultValue="482913" disabled />
          <OtpInput size={size} label="Read only" defaultValue="482913" readOnly />
          <OtpInput size={size} label="Masked" defaultValue="482" mask />
        </div>
      ))}
    </div>
  ),
};

export const Lengths: Story = {
  render: () => (
    <div className="flex max-w-full flex-col gap-4">
      <OtpInput label="Four digits" length={4} defaultValue="48" />
      <OtpInput label="Six digits, in pairs" groupSize={2} defaultValue="482913" />
      <OtpInput label="Eight digits" length={8} defaultValue="48291357" />
      <OtpInput label="Six digits, no dash" groupSize={0} />
      <OtpInput label="Letters and digits" validationType="alphanumeric" defaultValue="A7K" />
      <OtpInput
        label="A label long enough to need more than one line above the circles of a short code"
        helper="And a helper that is just as long, to see that it wraps under them."
        length={4}
      />
    </div>
  ),
};

export const Loading: Story = {
  render: () => <LoadingDemo />,
};

function LoadingDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="flex flex-col items-start gap-4">
      <div data-testid="field">
        <OtpInput label="Verification code" defaultValue="482913" loading={loading} />
      </div>
      <Button variant="ghost" onClick={() => setLoading((was) => !was)}>
        Toggle loading
      </Button>
    </div>
  );
}

export const LoadingWave: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[120, 240, 360, 480, 600, 720, 960].map((at) => (
        <div key={at} className="flex items-center gap-6">
          <span className="w-16 text-body-2xs text-text-muted">{at} ms</span>
          <Frozen at={at}>
            <OtpInput aria-label={`Code at ${at} ms`} defaultValue="482913" loading />
          </Frozen>
        </div>
      ))}
    </div>
  ),
};

type Status = 'entering' | 'checking' | 'wrong' | 'right';

/** The verification card of the design. Every code but 123456 is wrong. */
function VerificationCard({
  name,
  initialCode,
  initialStatus = 'entering',
}: {
  name: string;
  initialCode: string;
  initialStatus?: Status;
}) {
  const [code, setCode] = useState(initialCode);
  const [status, setStatus] = useState<Status>(initialStatus);
  const [sent, setSent] = useState(false);
  const circles = useRef<HTMLDivElement>(null);
  const check = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(check.current), []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (status === 'checking') return;
    if (status === 'wrong') {
      setCode('');
      setStatus('entering');
      circles.current?.querySelector('input')?.focus();
      return;
    }
    if (code.length < 6) return;
    setStatus('checking');
    check.current = setTimeout(() => setStatus(code === '123456' ? 'right' : 'wrong'), 2000);
  };

  return (
    <form
      data-testid={name}
      onSubmit={submit}
      className="flex w-100 max-w-full flex-col items-center gap-4 rounded-xl bg-surface-raised p-6 text-center shadow-soft-4"
    >
      <h4 className="text-heading-h4 text-text">Check your email</h4>
      <p className="text-body-sm text-text-muted">
        Enter the 6-digit code we sent to anna@lurt.dev.
      </p>
      <OtpInput
        ref={circles}
        aria-label="Verification code"
        name="code"
        value={code}
        onValueChange={(next) => {
          setCode(next);
          setStatus('entering');
        }}
        onValueComplete={() => setSent(false)}
        loading={status === 'checking'}
        loadingLabel="Checking the code"
        readOnly={status === 'checking'}
        error={status === 'wrong' ? 'That code is wrong or has expired.' : undefined}
        // The card's line is 13px, 16px under the circles.
        className="items-center text-center **:data-field-error:pt-4 **:data-field-error:text-body-sm"
      />
      <Button
        type="submit"
        size="md"
        className="w-full"
        disabled={status === 'checking' || (status !== 'wrong' && code.length < 6)}
        focusableWhenDisabled
      >
        {status === 'wrong' ? 'Try again' : status === 'right' ? 'Verified' : 'Verify'}
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          setCode('');
          setStatus('entering');
          setSent(true);
        }}
      >
        Resend code
      </Button>
      <span role="status" className="sr-only">
        {sent ? 'A new code is on its way.' : status === 'right' ? 'Code verified.' : ''}
      </span>
    </form>
  );
}

export const Examples: Story = {
  render: () => (
    <div className={cn('flex max-w-full flex-wrap items-start gap-8')}>
      <VerificationCard name="entering" initialCode="482" />
      <VerificationCard name="wrong" initialCode="482913" initialStatus="wrong" />
    </div>
  ),
};

/** Changes from outside the field, to watch it move. */
function MotionDemo() {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [loading, setLoading] = useState(false);
  return (
    <div className="flex w-90 max-w-full flex-col gap-4">
      <div data-testid="field">
        <OtpInput
          label="Verification code"
          helper="Enter the 6-digit code."
          error={wrong ? 'That code is wrong or has expired.' : undefined}
          value={code}
          onValueChange={setCode}
          loading={loading}
        />
      </div>
      <p data-testid="below" className="text-body-sm text-text-muted">
        What follows the field.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => setCode('482913')}>
          Fill
        </Button>
        <Button variant="ghost" onClick={() => setCode('')}>
          Clear
        </Button>
        <Button variant="ghost" onClick={() => setWrong((was) => !was)}>
          Toggle error
        </Button>
        <Button variant="ghost" onClick={() => setLoading((was) => !was)}>
          Toggle loading
        </Button>
      </div>
    </div>
  );
}

export const Motion: Story = { render: () => <MotionDemo /> };

function FormDemo() {
  const [sent, setSent] = useState('');
  const [completed, setCompleted] = useState('');
  return (
    <FieldForm
      className="w-90 max-w-full"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('code')));
      }}
    >
      <OtpInput label="Verification code" name="code" required onValueComplete={setCompleted} />
      <div className="flex gap-2">
        <Button type="submit">Verify</Button>
        <Button type="reset" variant="ghost">
          Reset
        </Button>
      </div>
      <output data-testid="sent" className="text-body-sm text-text-muted">
        {sent}
      </output>
      <output data-testid="completed" className="text-body-sm text-text-muted">
        {completed}
      </output>
    </FieldForm>
  );
}

export const InForm: Story = { render: () => <FormDemo /> };

export const InAField: Story = {
  render: () => (
    <div className="flex w-90 max-w-full flex-col gap-4">
      <Field label="Verification code" description="Sent to anna@lurt.dev." required>
        <OtpInput required defaultValue="48" />
      </Field>
      <Field label="Backup code" status="validating" message="Checking the code…">
        <OtpInput defaultValue="482913" />
      </Field>
      <Field label="Recovery code" disabled>
        <OtpInput />
      </Field>
    </div>
  ),
};
