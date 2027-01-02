import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { Radio } from './radio';
import { RadioGroup } from './radio-group';
import * as stories from './radio.stories';

describe('Radio', () => {
  it('is named and described, and picked by a click on its text', async () => {
    render(
      <RadioGroup aria-label="Plan">
        <Radio value="pro" label="Pro" description="Unlimited projects." />
      </RadioGroup>,
    );
    const radio = screen.getByRole('radio', { name: 'Pro' });
    expect(radio).toHaveAccessibleDescription('Unlimited projects.');
    await userEvent.click(screen.getByText('Unlimited projects.'));
    expect(radio).toBeChecked();
  });

  it('is disabled by a disabled fieldset around it, as long as that lasts', async () => {
    const onValueChange = vi.fn();
    const group = (disabled: boolean) => (
      <fieldset disabled={disabled}>
        <RadioGroup aria-label="Plan" defaultValue="free" onValueChange={onValueChange}>
          <Radio value="free" label="Free" />
          <Radio value="pro" label="Pro" />
        </RadioGroup>
      </fieldset>
    );
    const { rerender } = render(group(true));
    const [free, pro] = screen.getAllByRole('radio');
    expect(pro).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(pro!);
    await userEvent.click(screen.getByText('Pro'));
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();

    rerender(group(false));
    await waitFor(() => expect(pro).not.toHaveAttribute('aria-disabled'));
    await userEvent.tab();
    expect(free).toHaveFocus();
  });

  it('reads a description of yours after its own, not instead of it', () => {
    render(
      <>
        <RadioGroup aria-label="Plan">
          <Radio
            value="pro"
            label="Pro"
            description="Unlimited projects."
            aria-describedby="hint"
          />
          <Radio
            value="free"
            label="Free"
            description="One project."
            aria-describedby={undefined}
          />
        </RadioGroup>
        <p id="hint">Billed yearly.</p>
      </>,
    );
    expect(screen.getByRole('radio', { name: 'Pro' })).toHaveAccessibleDescription(
      'Unlimited projects. Billed yearly.',
    );
    expect(screen.getByRole('radio', { name: 'Free' })).toHaveAccessibleDescription('One project.');
  });

  it.each([
    ['sm', 'size-4'],
    ['md', 'size-5'],
  ] as const)('sizes %s', (size, expected) => {
    render(
      <RadioGroup aria-label="Plan">
        <Radio value="pro" aria-label="Pro" size={size} />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio')).toHaveClass(expected, 'rounded-full', 'motion-state');
  });

  it('cannot be picked when disabled', async () => {
    render(
      <RadioGroup aria-label="Plan">
        <Radio value="pro" label="Pro" disabled />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByText('Pro'));
    expect(screen.getByRole('radio')).not.toBeChecked();
    expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible when checked, disabled, required or described only', async () => {
    render(
      <RadioGroup aria-label="Plan" defaultValue="free" required>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" description="Unlimited projects." disabled />
        <Radio value="team" aria-label="Team" description="Shared billing." />
        <Radio value="none" aria-label="None" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
    // The description never takes over the name.
    expect(screen.getByRole('radio', { name: 'Team' })).toHaveAccessibleDescription(
      'Shared billing.',
    );
    await expectNoA11yViolations();
  });

  it('renders no text that was not given', () => {
    const { container } = render(
      <RadioGroup aria-label="Plan">
        <Radio value="pro" label="" description={false} aria-label="Pro" />
      </RadioGroup>,
    );
    expect(container.querySelector('label')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Pro' })).not.toHaveAttribute('aria-describedby');
  });

  it('takes zero for a label', () => {
    render(
      <RadioGroup aria-label="Count">
        <Radio value="0" label={0} />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio')).toHaveAccessibleName('0');
  });

  it('forwards to the control, and keeps the caller handlers beside its own', async () => {
    const ref = createRef<HTMLSpanElement>();
    const onClick = vi.fn();
    const onFocus = vi.fn();
    render(
      <RadioGroup aria-label="Plan">
        <Radio
          ref={ref}
          value="pro"
          label="Pro"
          className="mine"
          style={{ order: 2 }}
          data-testid="control"
          aria-controls="details"
          onClick={onClick}
          onFocus={onFocus}
        />
      </RadioGroup>,
    );
    const radio = screen.getByRole('radio');
    expect(ref.current).toBe(radio);
    expect(screen.getByTestId('control')).toBe(radio);
    expect(radio).toHaveStyle({ order: '2' });
    expect(radio).toHaveAttribute('aria-controls', 'details');
    expect(radio.parentElement).toHaveClass('mine');
    await userEvent.click(radio);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onFocus).toHaveBeenCalled();
    expect(radio).toBeChecked();
  });

  it('gives its id to the native input, for a label of your own', async () => {
    render(
      <RadioGroup aria-label="Plan">
        <label htmlFor="pro">Pro</label>
        <Radio id="pro" value="pro" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByText('Pro'));
    expect(screen.getByRole('radio', { name: 'Pro' })).toBeChecked();
  });

  it('lets forced colours see the dot', () => {
    render(
      <RadioGroup aria-label="Plan" defaultValue="pro">
        <Radio value="pro" aria-label="Pro" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio').firstChild).toHaveClass('forced-colors:bg-[Highlight]');
  });
});

describe('invalid', () => {
  const group = (props: Partial<Parameters<typeof RadioGroup>[0]> = {}) => (
    <RadioGroup aria-label="Plan" {...props}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
    </RadioGroup>
  );

  it('marks every radio of a group in an invalid Field', () => {
    const { rerender } = render(
      <Field status="invalid" message="Pick a plan.">
        {group()}
      </Field>,
    );
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toHaveAttribute('data-invalid');
      expect(radio).toHaveClass('choice-invalid');
    }
    rerender(<Field>{group()}</Field>);
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).not.toHaveAttribute('data-invalid');
    }
  });

  it('marks them after a Form is sent without a required choice', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="plan" label="Plan">
          {group({ required: true })}
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toHaveAttribute('data-invalid');
    }
  });

  it('keeps an aria-invalid of the group on the group, where the styles read it', async () => {
    const { container } = render(group({ 'aria-invalid': true }));
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true');
    await expectNoA11yViolations(container);
  });
});
