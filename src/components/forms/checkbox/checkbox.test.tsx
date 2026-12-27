import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './checkbox';

const box = () => screen.getByRole('checkbox');
const marks = () => [...box().querySelectorAll('.checkbox-mark .checkbox-mark')];

describe('Checkbox', () => {
  it('is named by the label and described by the description', () => {
    render(<Checkbox label="Email" description="Every morning." />);
    expect(box()).toHaveAccessibleName('Email');
    expect(box()).toHaveAccessibleDescription('Every morning.');
  });

  it.each(['Email', 'Every morning.'])('toggles when %s is clicked', async (text) => {
    const onCheckedChange = vi.fn();
    render(
      <Checkbox label="Email" description="Every morning." onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByText(text));
    expect(box()).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledOnce();
  });

  it('toggles once on a click on the box, and with Space', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Email" onCheckedChange={onCheckedChange} />);
    await userEvent.click(box());
    expect(box()).toBeChecked();
    await userEvent.keyboard(' ');
    expect(box()).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('works controlled', async () => {
    function Controlled() {
      const [checked, setChecked] = useState(true);
      return <Checkbox label={checked ? 'On' : 'Off'} checked={checked} onCheckedChange={setChecked} />;
    }
    render(<Controlled />);
    await userEvent.click(screen.getByText('On'));
    expect(box()).not.toBeChecked();
    expect(screen.getByText('Off')).toBeInTheDocument();
  });

  it('removes the mark once unchecked', async () => {
    render(<Checkbox label="Email" defaultChecked />);
    expect(box().querySelector('svg')).not.toBeNull();
    await userEvent.click(box());
    await waitFor(() => expect(box().querySelector('svg')).toBeNull());
  });

  it('draws the tick from its short end, along a path the animation can measure', () => {
    render(<Checkbox label="Email" defaultChecked />);
    const tick = box().querySelector('path');
    expect(tick).toHaveAttribute('d', 'M4 12l5 5L20 6');
    expect(tick).toHaveAttribute('pathLength', '1');
    expect(tick).toHaveClass('checkbox-stroke');
  });

  it('keeps the mark out of the flow, so checking cannot move the row', () => {
    render(<Checkbox label="Email" defaultChecked />);
    expect(box().firstElementChild).toHaveClass('absolute', 'inset-0');
  });

  it('shows a dash when indeterminate and swaps it for a tick', () => {
    const { rerender } = render(<Checkbox label="All" checked={false} indeterminate />);
    expect(box()).toHaveAttribute('aria-checked', 'mixed');
    const [tick, dash] = marks();
    expect(tick).toHaveAttribute('data-inactive');
    expect(dash).not.toHaveAttribute('data-inactive');

    rerender(<Checkbox label="All" checked />);
    expect(tick).not.toHaveAttribute('data-inactive');
    expect(dash).toHaveAttribute('data-inactive');
  });

  it('cannot be toggled when disabled', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Email" disabled onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('Email'));
    await userEvent.tab();
    expect(box()).toHaveAttribute('aria-disabled', 'true');
    expect(box()).not.toHaveFocus();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it.each([
    ['sm', 'size-4', 'rounded-[5px]'],
    ['md', 'size-5', 'rounded-[6px]'],
  ] as const)('sizes %s', (size, width, radius) => {
    render(<Checkbox aria-label="Email" size={size} />);
    expect(box()).toHaveClass(width, radius, 'motion-state');
  });

  it('can stand without text, with a ref and a class', () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<Checkbox aria-label="Select row" ref={ref} className="m-2" />);
    expect(box()).toHaveAccessibleName('Select row');
    expect(ref.current).toBe(box());
    expect(container.firstChild).toHaveClass('m-2');
  });

  it('submits with a form', () => {
    render(
      <form data-testid="form">
        <Checkbox label="Terms" name="terms" defaultChecked />
      </form>,
    );
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('terms')).toBe('on');
  });
});
