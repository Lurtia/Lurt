import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sun } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Segment, SegmentedControl, type SegmentedControlProps } from './segmented-control';

const Example = (props: SegmentedControlProps) => (
  <SegmentedControl aria-label="Period" defaultValue="week" {...props}>
    <Segment value="day">Day</Segment>
    <Segment value="week">Week</Segment>
    <Segment value="month">Month</Segment>
    <Segment value="year" disabled>
      Year
    </Segment>
  </SegmentedControl>
);

const segment = (name: string) => screen.getByRole('radio', { name });

describe('SegmentedControl', () => {
  it('is a group with one segment selected', () => {
    render(<Example />);
    expect(screen.getByRole('radiogroup', { name: 'Period' })).toBeInTheDocument();
    expect(segment('Week')).toBeChecked();
    expect(segment('Day')).not.toBeChecked();
  });

  it('selects on click and keeps the selection when clicked again', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.click(segment('Day'));
    await userEvent.click(segment('Day'));
    expect(segment('Day')).toBeChecked();
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('day', expect.anything());
  });

  it('is one tab stop, and the arrows select', async () => {
    render(<Example />);
    await userEvent.tab();
    expect(segment('Week')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(segment('Month')).toHaveFocus();
    expect(segment('Month')).toBeChecked();
  });

  it('ignores a disabled segment', async () => {
    render(<Example />);
    await userEvent.click(segment('Year'));
    expect(segment('Year')).not.toBeChecked();
    expect(segment('Week')).toBeChecked();
  });

  it('follows a controlled value', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value="week" onValueChange={onValueChange} />);
    await userEvent.click(segment('Day'));
    expect(segment('Week')).toBeChecked();
    rerender(<Example value="day" onValueChange={onValueChange} />);
    expect(segment('Day')).toBeChecked();
  });

  it.each([
    ['sm', 'min-h-6', 'text-label-sm'],
    ['md', 'min-h-8', 'text-label-md'],
    ['lg', 'min-h-10', 'text-label-lg'],
  ] as const)('sizes %s', (size, height, text) => {
    render(<Example size={size} />);
    expect(segment('Day')).toHaveClass(height, text);
  });

  it('shares the width when full width', () => {
    render(<Example fullWidth />);
    expect(screen.getByRole('radiogroup')).toHaveClass('w-full');
    expect(segment('Day')).toHaveClass('flex-1');
  });

  it('names an icon-only segment with aria-label', () => {
    render(
      <SegmentedControl aria-label="Theme" defaultValue="light">
        <Segment value="light" icon={<Sun />} aria-label="Light" />
      </SegmentedControl>,
    );
    expect(segment('Light')).toBeChecked();
  });
});
