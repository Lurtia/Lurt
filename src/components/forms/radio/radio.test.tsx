import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Radio } from './radio';
import { RadioGroup } from './radio-group';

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
});
