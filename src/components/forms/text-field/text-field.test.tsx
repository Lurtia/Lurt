import { Form } from '@base-ui/react/form';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Search } from 'lucide-react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TextField } from './text-field';

const control = () => screen.getByRole('textbox').parentElement!;

describe('TextField', () => {
  it('is named by its label and described by the helper text', () => {
    render(<TextField label="Email" helper="We never share it." />);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'We never share it.',
    );
  });

  it('passes input props and the ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextField aria-label="Email" ref={ref} type="email" name="email" placeholder="you@x.com" />,
    );
    const input = screen.getByPlaceholderText('you@x.com');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('name', 'email');
    expect(ref.current).toBe(input);
  });

  it.each([
    ['sm', 'h-8', 'text-body-sm'],
    ['md', 'h-10', 'text-body-md'],
    ['lg', 'h-12', 'text-body-lg'],
  ] as const)('sizes %s', (size, height, text) => {
    render(<TextField aria-label="Name" size={size} />);
    expect(control()).toHaveClass(height, text, 'rounded-full', 'field-border', 'motion-state');
  });

  it('puts className on the outermost element', () => {
    const { container } = render(<TextField aria-label="Name" className="w-40" />);
    expect(container.firstChild).toHaveClass('w-40');
    expect(container.firstChild).not.toHaveClass('w-full');
  });

  it('works uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<TextField aria-label="Name" defaultValue="Lu" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), 'rt');
    expect(screen.getByRole('textbox')).toHaveValue('Lurt');
    expect(onValueChange).toHaveBeenLastCalledWith('Lurt', expect.anything());
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('a');
      return (
        <TextField
          aria-label="Name"
          value={value}
          onValueChange={(next) => setValue(next.toUpperCase())}
        />
      );
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole('textbox'), 'b');
    expect(screen.getByRole('textbox')).toHaveValue('AB');
  });

  it('cannot be typed in or focused when disabled', async () => {
    render(<TextField label="Name" helper="Help" disabled />);
    const input = screen.getByRole('textbox');
    await userEvent.tab();
    await userEvent.type(input, 'x');
    expect(input).toBeDisabled();
    expect(input).not.toHaveFocus();
    expect(input).toHaveValue('');
    expect(screen.getByText('Name')).toHaveAttribute('data-disabled');
  });

  it('shows the error in place of the helper text, and brings the helper back', async () => {
    const field = (error?: string) => (
      <TextField label="Name" helper="Your full name." error={error} />
    );
    const { rerender } = render(field());
    const input = screen.getByRole('textbox');
    expect(input).not.toHaveAttribute('aria-invalid');

    rerender(field('This field is required.'));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('This field is required.');
    await waitFor(() => expect(screen.queryByText('Your full name.')).not.toBeInTheDocument());

    rerender(field());
    expect(input).not.toHaveAttribute('aria-invalid');
    await waitFor(() =>
      expect(screen.queryByText('This field is required.')).not.toBeInTheDocument(),
    );
    expect(input).toHaveAccessibleDescription('Your full name.');
  });

  it('keeps the helper text when error is just true', () => {
    render(<TextField label="Name" helper="Required." error />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Required.');
  });

  it('shows what a Base UI Form reports for its name', () => {
    render(
      <Form errors={{ email: 'This address is taken.' }}>
        <TextField label="Email" name="email" />
      </Form>,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('This address is taken.');
  });

  it('shows the browser validation message on submit', async () => {
    render(
      <Form>
        <TextField label="Email" name="email" required />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/\S/);
  });

  it('focuses the input when the icon is pressed', async () => {
    const { container } = render(<TextField aria-label="Search" leadingIcon={<Search />} />);
    await userEvent.click(container.querySelector('svg')!);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('does so inside something focusable, such as a dialog', async () => {
    const { container } = render(
      <div tabIndex={-1}>
        <TextField aria-label="Search" leadingIcon={<Search />} />
      </div>,
    );
    await userEvent.click(container.querySelector('svg')!);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('leaves a button in the trailing slot to its own job', async () => {
    const onClick = vi.fn();
    render(
      <TextField
        aria-label="Password"
        trailingIcon={
          <button type="button" onClick={onClick}>
            Show
          </button>
        }
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('adds and removes an icon', async () => {
    const field = (icon: boolean) => (
      <TextField aria-label="Search" leadingIcon={icon ? <Search /> : null} />
    );
    const { container, rerender } = render(field(false));
    expect(container.querySelector('svg')).toBeNull();
    rerender(field(true));
    expect(container.querySelector('svg')).not.toBeNull();
    rerender(field(false));
    await waitFor(() => expect(container.querySelector('svg')).toBeNull());
  });
});
