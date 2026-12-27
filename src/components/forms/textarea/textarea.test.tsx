import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Textarea } from './textarea';

describe('Textarea', () => {
  it('is a textarea named by its label and described by the helper text', () => {
    render(<Textarea label="Description" helper="Optional." />);
    const textarea = screen.getByRole('textbox', { name: 'Description' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAccessibleDescription('Optional.');
    expect(textarea).toHaveClass('rounded-[20px]', 'min-h-24', 'field-border', 'motion-state');
  });

  it('passes textarea props and the ref through', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea aria-label="Note" ref={ref} rows={6} name="note" maxLength={10} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '6');
    expect(textarea).toHaveAttribute('name', 'note');
    expect(textarea).toHaveAttribute('maxlength', '10');
    expect(ref.current).toBe(textarea);
  });

  it('takes several lines, uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<Textarea aria-label="Note" defaultValue="one" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), '{Enter}two');
    expect(screen.getByRole('textbox')).toHaveValue('one\ntwo');
    expect(onValueChange).toHaveBeenLastCalledWith('one\ntwo', expect.anything());
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('');
      return <Textarea aria-label="Note" value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole('textbox'), 'hi');
    expect(screen.getByRole('textbox')).toHaveValue('hi');
  });

  it('marks an error', () => {
    render(<Textarea label="Note" error="Too short." />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('data-invalid');
    expect(textarea).toHaveAccessibleDescription('Too short.');
  });

  it('cannot be typed in when disabled', async () => {
    render(<Textarea aria-label="Note" disabled />);
    await userEvent.type(screen.getByRole('textbox'), 'x');
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});
