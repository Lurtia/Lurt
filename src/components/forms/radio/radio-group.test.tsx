import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Radio } from './radio';
import { RadioGroup, type RadioGroupProps } from './radio-group';

function Plans(props: RadioGroupProps) {
  return (
    <RadioGroup aria-label="Plan" {...props}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
    </RadioGroup>
  );
}

const radio = (name: string) => screen.getByRole('radio', { name });

describe('RadioGroup', () => {
  it('holds one choice, uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<Plans defaultValue="free" onValueChange={onValueChange} />);
    expect(screen.getByRole('radiogroup', { name: 'Plan' })).toBeInTheDocument();
    await userEvent.click(screen.getByText('Pro'));
    expect(radio('Pro')).toBeChecked();
    expect(radio('Free')).not.toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('pro', expect.anything());
    // The old dot leaves.
    await waitFor(() => expect(radio('Free').childElementCount).toBe(0));
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('pro');
      return (
        <>
          <Plans value={value} onValueChange={setValue} />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(radio('Free'));
    expect(screen.getByRole('status')).toHaveTextContent('free');
  });

  it('moves the choice with the arrow keys', async () => {
    render(<Plans defaultValue="free" />);
    await userEvent.tab();
    expect(radio('Free')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('Pro')).toHaveFocus();
    expect(radio('Pro')).toBeChecked();
  });

  it('disables every radio', async () => {
    render(<Plans disabled />);
    await userEvent.click(screen.getByText('Pro'));
    expect(radio('Pro')).not.toBeChecked();
  });

  it('merges className', () => {
    render(<Plans className="flex-row" />);
    expect(screen.getByRole('radiogroup')).toHaveClass('flex-row', 'gap-4');
    expect(screen.getByRole('radiogroup')).not.toHaveClass('flex-col');
  });
});
