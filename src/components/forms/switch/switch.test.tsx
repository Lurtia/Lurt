import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Switch } from './switch';

const toggle = () => screen.getByRole('switch');

describe('Switch', () => {
  it('is named and described, and flipped by a click on its text or by Space', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="Sounds" description="On new messages." onCheckedChange={onCheckedChange} />,
    );
    expect(toggle()).toHaveAccessibleName('Sounds');
    expect(toggle()).toHaveAccessibleDescription('On new messages.');
    await userEvent.click(screen.getByText('Sounds'));
    expect(toggle()).toBeChecked();
    toggle().focus();
    await userEvent.keyboard(' ');
    expect(toggle()).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('works controlled', async () => {
    function Controlled() {
      const [checked, setChecked] = useState(false);
      return (
        <>
          <Switch aria-label="Sounds" checked={checked} onCheckedChange={setChecked} />
          <output>{String(checked)}</output>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(toggle());
    expect(screen.getByRole('status')).toHaveTextContent('true');
  });

  it('cannot be flipped when disabled', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="Sounds" disabled onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('Sounds'));
    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it.each([
    ['sm', 'w-7', 'size-3', 'data-checked:translate-x-3'],
    ['md', 'w-9', 'size-4', 'data-checked:translate-x-4'],
    ['lg', 'w-11', 'size-5', 'data-checked:translate-x-5'],
  ] as const)('sizes %s', (size, track, thumb, travel) => {
    render(<Switch aria-label="Sounds" size={size} />);
    expect(toggle()).toHaveClass(track, 'motion-state');
    expect(toggle().firstElementChild).toHaveClass(thumb, travel, 'motion-state');
  });
});
