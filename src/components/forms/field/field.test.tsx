import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useActionState, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { CheckboxGroup } from '../checkbox-group';
import { PasswordInput } from '../password-input';
import { Radio, RadioGroup } from '../radio';
import { Select } from '../select';
import { Switch } from '../switch';
import { TextField } from '../text-field';
import { Textarea } from '../textarea';
import { Field, type FieldStatus } from './field';
import * as stories from './field.stories';
import { Form } from './form';

/** Long enough for an announcement, which is delayed twice. */
const announced = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));
const announcements = () => screen.queryAllByRole('status').map((region) => region.textContent);

const options = [
  { value: 'pl', label: 'Poland' },
  { value: 'de', label: 'Germany' },
];

const controls = [
  ['TextField', 'textbox', <TextField key="c" />],
  ['Textarea', 'textbox', <Textarea key="c" />],
  ['Select', 'combobox', <Select key="c" options={options} />],
  ['Checkbox', 'checkbox', <Checkbox key="c" />],
  ['Switch', 'switch', <Switch key="c" />],
] as const;

describe('Field', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each(controls)('names and describes a %s', async (_, role, control) => {
    render(
      <Field label="Label" description="Description." message="Message.">
        {control}
      </Field>,
    );
    const element = screen.getByRole(role);
    expect(element).toHaveAccessibleName('Label');
    expect(element).toHaveAccessibleDescription('Description. Message.');
    await expectNoA11yViolations();
  });

  it('names, describes and disables a PasswordInput', async () => {
    const { rerender } = render(
      <Field label="Password" message="At least 8 characters.">
        <PasswordInput />
      </Field>,
    );
    const input = document.querySelector('input')!;
    expect(input).toHaveAccessibleName('Password');
    expect(input).toHaveAccessibleDescription('At least 8 characters.');
    await expectNoA11yViolations();
    rerender(
      <Field label="Password" disabled>
        <PasswordInput />
      </Field>,
    );
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
  });

  it('names a group of radios, and leaves each radio its own name', async () => {
    const user = userEvent.setup();
    render(
      <Field label="Billing" message="Change it any time.">
        <RadioGroup>
          <Radio value="monthly" label="Monthly" />
          <Radio value="yearly" label="Yearly" />
        </RadioGroup>
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Billing');
    const [monthly, yearly] = screen.getAllByRole('radio');
    expect(monthly).toHaveAccessibleName('Monthly');
    expect(yearly).toHaveAccessibleName('Yearly');
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The group's label is nobody's: it picks no radio.
    await user.click(screen.getByText('Billing'));
    expect(monthly).not.toBeChecked();
    await user.click(screen.getByText('Yearly'));
    expect(yearly).toBeChecked();
  });

  it('names the list of a select after the field', async () => {
    const user = userEvent.setup();
    render(
      <Field label="Country">
        <Select options={options} />
      </Field>,
    );
    await user.click(screen.getByRole('combobox'));
    expect(await screen.findByRole('listbox')).toHaveAccessibleName('Country');
    await expectNoA11yViolations();
  });

  it('passes a press on its label to the control', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Field label="Name">
          <TextField />
        </Field>
        <Field label="Country">
          <Select options={options} />
        </Field>
        <Field label="Reports">
          <Switch />
        </Field>
      </>,
    );
    await user.click(screen.getByText('Name'));
    expect(screen.getByRole('textbox')).toHaveFocus();
    // A select takes focus and stays closed, as a native one does.
    await user.click(screen.getByText('Country'));
    expect(screen.getByRole('combobox')).toHaveFocus();
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    await user.click(screen.getByText('Reports'));
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('marks a required and an optional field', () => {
    render(
      <>
        <Field label="Email" required>
          <TextField required />
        </Field>
        <Field label="About" optional>
          <Textarea />
        </Field>
        <Field label="Telefon" optional optionalLabel="Opcjonalne">
          <TextField />
        </Field>
      </>,
    );
    const [email, about, phone] = screen.getAllByRole('textbox');
    // The asterisk is for the eye; `required` says it.
    expect(email).toHaveAccessibleName('Email');
    expect(email).toBeRequired();
    expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
    expect(about).toHaveAccessibleName('About Optional');
    expect(phone).toHaveAccessibleName('Telefon Opcjonalne');
  });

  it.each<[FieldStatus, boolean]>([
    ['default', false],
    ['invalid', true],
    ['valid', false],
    ['warning', false],
    ['validating', false],
  ])('%s: marks the control invalid: %s', async (state, invalid) => {
    render(
      <Field label="Email" message="Message." status={state}>
        <TextField />
      </Field>,
    );
    const input = screen.getByRole('textbox');
    if (invalid) expect(input).toHaveAttribute('aria-invalid', 'true');
    else expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('Message.');
    await expectNoA11yViolations();
  });

  it('can be told it is invalid without a message', () => {
    render(
      <Field label="Email" invalid>
        <TextField />
      </Field>,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('announces a new state once, after the label, but not a default or first one', async () => {
    const { rerender } = render(
      <Field label="Address" message="Pick one.">
        <TextField />
      </Field>,
    );
    const show = async (state: FieldStatus, message: string) => {
      rerender(
        <Field label="Address" status={state} message={message}>
          <TextField />
        </Field>,
      );
      await announced();
    };
    await show('default', 'Pick another.');
    expect(announcements()).toEqual([]);
    await show('validating', 'Checking…');
    await show('valid', 'Available.');
    await show('warning', '2 characters left.');
    await show('warning', '1 character left.');
    expect(announcements()).toEqual([
      'Address: Checking…',
      'Address: Available.',
      'Address: 2 characters left.',
    ]);
  });

  it('disables the control and says so on its texts', () => {
    render(
      <Field label="Region" description="Set when created." message="Ask an admin." disabled>
        <TextField />
      </Field>,
    );
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByText('Set when created.').closest('[aria-disabled]')).not.toBeNull();
    expect(screen.getByText('Ask an admin.').closest('[aria-disabled]')).not.toBeNull();
  });

  it.each(controls)('disables a %s', (_, role, control) => {
    render(
      <Field label="Label" disabled>
        {control}
      </Field>,
    );
    const element = screen.getByRole(role);
    expect(
      element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true',
    ).toBe(true);
  });

  it('takes the ref, the class and the other attributes on its root', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLDivElement>();
    const click = vi.fn();
    render(
      <Field
        ref={ref}
        label="Email"
        className="mine"
        style={{ marginTop: 4 }}
        id="root"
        data-testid="root"
        aria-label="Root"
        onClick={click}
      >
        <TextField />
      </Field>,
    );
    const root = screen.getByTestId('root');
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('mine', 'group/field');
    expect(root).toHaveStyle({ marginTop: '4px' });
    expect(root).toHaveAttribute('id', 'root');
    expect(root).toHaveAttribute('aria-label', 'Root');
    await user.click(screen.getByText('Email'));
    expect(click).toHaveBeenCalled();
  });

  it('keeps the control mounted while its state and texts change', async () => {
    const user = userEvent.setup();
    function Example() {
      const [value, setValue] = useState('');
      return (
        <Field
          label={value ? 'Your email' : 'Email'}
          description={value ? undefined : 'Work address.'}
          status={value.includes('@') ? 'valid' : value ? 'invalid' : 'default'}
          message={value ? 'Checked.' : undefined}
          required={value.length > 1}
        >
          <TextField value={value} onValueChange={setValue} />
        </Field>
      );
    }
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    const input = screen.getByRole('textbox');
    await user.type(input, 'a@b');
    expect(screen.getByRole('textbox')).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveValue('a@b');
  });

  it('keeps a control given `helper` or `error` of its own inside the field', () => {
    render(
      <Field label="Email" message="From the field.">
        <TextField helper="Not shown." error="Nor this." />
      </Field>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Email');
    expect(screen.queryByText('Not shown.')).toBeNull();
    expect(screen.queryByText('Nor this.')).toBeNull();
  });

  it('renders without any of its texts, and with empty ones', async () => {
    render(
      <Field label="" description="" message="">
        <TextField aria-label="Note" />
      </Field>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Note');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
    expect(document.querySelector('label')).toBeNull();
    await expectNoA11yViolations();
  });
});

describe('Form', () => {
  function Example({ onFormSubmit }: { onFormSubmit: (values: object) => void }) {
    const [errors, setErrors] = useState<Record<string, string>>({});
    return (
      <Form
        aria-label="Account"
        errors={errors}
        onFormSubmit={(values) => {
          onFormSubmit(values);
          setErrors(values.name === 'lurt' ? { name: 'That name is taken.' } : {});
        }}
      >
        <Field
          name="name"
          label="Name"
          message="Seen by everyone."
          validate={(value) => (String(value).includes(' ') ? 'Use no spaces.' : null)}
        >
          <TextField required />
        </Field>
        <Field name="plan" label="Plan">
          <Select options={options} defaultValue="pl" />
        </Field>
        <Button type="submit">Create</Button>
        <Button type="reset">Reset</Button>
      </Form>
    );
  }

  it('is a column of fields, 16px apart, with its own class and ref', () => {
    const ref = createRef<HTMLFormElement>();
    render(<Form ref={ref} aria-label="Account" className="mine" />);
    expect(ref.current).toBe(screen.getByRole('form'));
    expect(ref.current).toHaveClass('flex', 'flex-col', 'gap-4', 'mine');
  });

  it('shows what validation reports in place of the message, and focuses the field', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<Example onFormSubmit={submit} />);
    const input = screen.getByRole('textbox');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(submit).not.toHaveBeenCalled();
    await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
    expect(input).toHaveFocus();
    expect(document.querySelector('[data-field-error]')).not.toBeEmptyDOMElement();
    await expectNoA11yViolations();

    await user.type(input, 'a b');
    expect(await screen.findByText('Use no spaces.')).toBeVisible();
    await user.clear(input);
    await user.type(input, 'ab');
    await waitFor(() => expect(input).not.toHaveAttribute('aria-invalid'));
  });

  it('submits by name, shows the errors of a server and takes them back', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<Example onFormSubmit={submit} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'lurt');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(submit).toHaveBeenCalledWith({ name: 'lurt', plan: 'pl' });
    expect(await screen.findByText('That name is taken.')).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/That name is taken\./);
    await user.type(input, 's');
    await waitFor(() => expect(screen.queryByText('That name is taken.')).toBeNull());
  });

  it('resets with the form', async () => {
    const user = userEvent.setup();
    render(<Example onFormSubmit={() => {}} />);
    await user.type(screen.getByRole('textbox'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  describe('a reset after a submit', () => {
    const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    const errors = () =>
      [...document.querySelectorAll('[data-field-error]:not([data-leaving])')]
        .map((error) => error.textContent)
        .filter(Boolean);
    const invalid = () => document.querySelectorAll('[aria-invalid=true], [data-invalid]');

    function Required({
      validationMode,
      resetOnSubmit,
      serverError,
    }: {
      validationMode?: 'onChange';
      resetOnSubmit?: boolean;
      serverError?: boolean;
    }) {
      const [errors, setErrors] = useState<Record<string, string>>({});
      const form = useRef<HTMLFormElement>(null);
      return (
        <Form
          ref={form}
          aria-label="Account"
          errors={errors}
          onFormSubmit={() => {
            if (resetOnSubmit) form.current!.reset();
            if (serverError) setErrors({ name: 'That name is taken.' });
          }}
        >
          <Field name="name" label="Name" {...(validationMode && { validationMode })}>
            <TextField required />
          </Field>
          <Select label="Plan" name="plan" options={options} required />
          <Field name="terms" label="Terms" {...(validationMode && { validationMode })}>
            <Checkbox label="Accept" required />
          </Field>
          <Switch label="News" name="news" required />
          <CheckboxGroup label="Days" name="days">
            <Checkbox value="mon" label="Monday" required />
          </CheckboxGroup>
          <Button type="submit">Create</Button>
          <Button type="reset">Reset</Button>
        </Form>
      );
    }

    async function fill(user: ReturnType<typeof userEvent.setup>) {
      await user.type(screen.getByRole('textbox'), 'lurt');
      await user.click(screen.getByRole('combobox'));
      await user.click(await screen.findByRole('option', { name: 'Poland' }));
      for (const name of ['Accept', 'News', 'Monday']) await user.click(screen.getByText(name));
    }

    const create = () => screen.getByRole('button', { name: 'Create' });
    const reset = () => screen.getByRole('button', { name: 'Reset' });

    it('takes the errors away, until the next submit', async () => {
      const user = userEvent.setup();
      render(<Required />);
      await user.click(create());
      await waitFor(() => expect(errors()).not.toHaveLength(0));
      await user.click(reset());
      await waitFor(() => expect(errors()).toHaveLength(0));
      expect(invalid()).toHaveLength(0);
      expect(document.querySelectorAll('[data-dirty], [data-touched]')).toHaveLength(0);

      await user.click(create());
      await waitFor(() => expect(errors()).not.toHaveLength(0));
      await user.type(screen.getByRole('textbox'), 'a');
      await waitFor(() => expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid'));
    });

    it.each([
      ['by its button', {}],
      ['by the submit handler', { resetOnSubmit: true }],
      ['of fields that judge as they change', { validationMode: 'onChange' as const }],
    ])('does not judge the empty fields %s', async (_, props) => {
      const user = userEvent.setup();
      render(<Required {...props} />);
      await fill(user);
      await user.click(create());
      if (!('resetOnSubmit' in props)) await user.click(reset());
      await settled();
      expect(screen.getByRole('textbox')).toHaveValue('');
      expect(errors()).toHaveLength(0);
      expect(invalid()).toHaveLength(0);
    });

    it('takes back what a server said', async () => {
      const user = userEvent.setup();
      render(<Required serverError />);
      await fill(user);
      await user.click(create());
      expect(await screen.findByText('That name is taken.')).toBeVisible();
      await user.click(reset());
      await waitFor(() => expect(screen.queryByText('That name is taken.')).toBeNull());
      expect(invalid()).toHaveLength(0);
    });

    it('is left out where the reset is called off', async () => {
      const user = userEvent.setup();
      render(
        <Form onReset={(event) => event.preventDefault()}>
          <Field name="name" label="Name">
            <TextField required />
          </Field>
          <Button type="submit">Create</Button>
          <Button type="reset">Reset</Button>
        </Form>,
      );
      await user.click(create());
      await user.click(reset());
      await settled();
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('the reset React does after an action', () => {
    const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    function Saved({ on }: { on: 'the form' | 'the button' }) {
      const [errors, action] = useActionState<Record<string, string>>(
        async () => ({ name: 'That name is taken.', plan: 'That plan is full.' }),
        {},
      );
      return (
        <Form errors={errors} {...(on === 'the form' && { action })}>
          <Field name="name" label="Name">
            <TextField defaultValue="lurt" />
          </Field>
          <Select label="Plan" name="plan" options={options} defaultValue="pl" />
          <Button type="submit" {...(on === 'the button' && { formAction: action })}>
            Create
          </Button>
          <Button type="reset">Reset</Button>
        </Form>
      );
    }

    it.each(['the form', 'the button'] as const)(
      'leaves what an action of %s answered',
      async (on) => {
        const user = userEvent.setup();
        render(<Saved on={on} />);
        // Typed in, so the reset has a value to put back.
        await user.type(screen.getByRole('textbox'), 'x');
        await user.click(screen.getByRole('button', { name: 'Create' }));
        await settled();
        expect(screen.getByRole('textbox')).toHaveValue('lurt');
        expect(screen.getByText('That name is taken.')).toBeVisible();
        expect(screen.getByText('That plan is full.')).toBeVisible();
      },
    );
  });

  it('gives an error of your own precedence over the browser’s', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Field name="name" label="Name" status="invalid" message="Mine.">
          <TextField required />
        </Field>
        <Button type="submit">Create</Button>
      </Form>,
    );
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Mine.');
  });
});
