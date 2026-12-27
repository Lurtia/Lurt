import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProgressBar } from './progress-bar';
import { ProgressCircle } from './progress-circle';

const fill = () => screen.getByRole('progressbar').querySelector<HTMLElement>('.motion-progress')!;
const arc = () => screen.getByRole('progressbar').querySelector('[data-arc]')!;

describe('ProgressBar', () => {
  it('reports its value and fills that share of the track', () => {
    render(<ProgressBar value={25} aria-label="Upload" />);
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar).toHaveAttribute('aria-valuenow', '25');
    expect(fill()).toHaveStyle({ width: '25%' });
  });

  it('starts at 0 in the accent tone', () => {
    render(<ProgressBar aria-label="Upload" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(fill()).toHaveClass('bg-accent');
  });

  it.each([
    ['success', 'bg-progress-success'],
    ['warning', 'bg-progress-warning'],
    ['danger', 'bg-progress-danger'],
  ] as const)('colours the %s tone', (tone, expected) => {
    render(<ProgressBar tone={tone} value={50} aria-label="Upload" />);
    expect(fill()).toHaveClass(expected);
  });

  it('follows a new value on the same fill, so it can transition', () => {
    const { rerender } = render(<ProgressBar value={25} aria-label="Upload" />);
    const before = fill();
    rerender(<ProgressBar value={75} aria-label="Upload" />);
    expect(fill()).toBe(before);
    expect(before).toHaveStyle({ width: '75%' });
  });

  it('clamps values outside the range', () => {
    render(<ProgressBar value={140} aria-label="Upload" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(fill()).toHaveStyle({ width: '100%' });
  });
});

describe('ProgressCircle', () => {
  const offset = () => Number(arc().getAttribute('stroke-dashoffset'));
  const length = () => Number(arc().getAttribute('stroke-dasharray'));

  it('shows the percentage and draws that share of the ring', () => {
    render(<ProgressCircle value={25} aria-label="Storage" />);
    expect(screen.getByRole('progressbar', { name: 'Storage' })).toHaveTextContent('25%');
    expect(offset()).toBeCloseTo(length() * 0.75);
    expect(arc()).toHaveAttribute('stroke-linecap', 'round');
  });

  it('hides the arc at 0, where a round cap would leave a dot', () => {
    render(<ProgressCircle aria-label="Storage" />);
    expect(arc()).toHaveAttribute('opacity', '0');
  });

  it('counts to a new value', async () => {
    const { rerender } = render(<ProgressCircle value={25} aria-label="Storage" />);
    rerender(<ProgressCircle value={75} aria-label="Storage" />);
    await waitFor(() => expect(screen.getByRole('progressbar')).toHaveTextContent('75%'));
    expect(offset()).toBeCloseTo(length() * 0.25);
  });

  it('takes its share from min and max', () => {
    render(<ProgressCircle value={41} max={50} caption="used" aria-label="Storage" />);
    expect(screen.getByRole('progressbar')).toHaveTextContent('82%used');
    expect(offset()).toBeCloseTo(length() * 0.18);
  });
});
