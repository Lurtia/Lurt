// Progress is not focusable and takes no keys or pointer, so keyboard, focus,
// target size, touch, forms, disabled and controlled state do not apply: `value`
// is the only state and it is always the caller's.
import { Progress } from '@base-ui/react/progress';
import { act, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ProgressBar } from './progress-bar';
import { ProgressCircle, type ProgressCircleProps } from './progress-circle';
import * as stories from './progress.stories';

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

describe('both', () => {
  const parts = [
    ['ProgressBar', ProgressBar],
    ['ProgressCircle', ProgressCircle],
  ] as const;

  describe.each(parts)('%s', (_, Part) => {
    const root = () => screen.getByRole('progressbar');

    it('says its range, value and percentage', () => {
      render(<Part value={41} max={50} aria-label="Storage" />);
      expect(root()).toHaveAttribute('aria-valuemin', '0');
      expect(root()).toHaveAttribute('aria-valuemax', '50');
      expect(root()).toHaveAttribute('aria-valuenow', '41');
      expect(root()).toHaveAttribute('aria-valuetext', '82%');
    });

    it('takes its name from another element', () => {
      render(
        <>
          <h2 id="title">Upload</h2>
          <Part aria-labelledby="title" />
        </>,
      );
      expect(screen.getByRole('progressbar', { name: 'Upload' })).toBeInTheDocument();
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY])('counts %s as nothing done', (value) => {
      render(<Part value={value} min={10} max={20} aria-label="Upload" />);
      expect(root()).toHaveAttribute('aria-valuenow', '10');
      expect(root()).toHaveAttribute('aria-valuetext', '0%');
      expect(root()).not.toHaveAttribute('data-indeterminate');
      expect(root().querySelector('[data-empty]')).not.toBeNull();
    });

    it('stops at the ends of the range', () => {
      const { rerender } = render(<Part value={-20} aria-label="Upload" />);
      expect(root()).toHaveAttribute('aria-valuenow', '0');
      rerender(<Part value={140} aria-label="Upload" />);
      expect(root()).toHaveAttribute('aria-valuenow', '100');
      expect(root()).toHaveAttribute('data-complete');
      expect(root().querySelector('[data-empty]')).toBeNull();
    });

    it('takes an empty range without breaking', () => {
      render(<Part value={0} max={0} aria-label="Upload" />);
      expect(root().querySelector('[data-empty]')).not.toBeNull();
      expect(root().outerHTML).not.toContain('NaN');
    });

    it('passes the ref, attributes and handlers to the root', async () => {
      const ref = createRef<HTMLDivElement>();
      const onClick = vi.fn();
      render(
        <Part
          ref={ref}
          id="upload"
          className="mt-4"
          style={{ opacity: 0.5 }}
          data-testid="upload"
          aria-label="Upload"
          aria-describedby="note"
          onClick={onClick}
          getAriaValueText={(text) => `${text} sent`}
        />,
      );
      expect(ref.current).toBe(root());
      expect(root()).toHaveAttribute('id', 'upload');
      expect(root()).toHaveAttribute('data-testid', 'upload');
      expect(root()).toHaveAttribute('aria-describedby', 'note');
      expect(root()).toHaveAttribute('aria-valuetext', '0% sent');
      expect(root()).toHaveClass('mt-4');
      expect(root()).toHaveStyle({ opacity: '0.5' });
      act(() => root().click());
      expect(onClick).toHaveBeenCalledOnce();
    });

    it('works in Strict Mode', () => {
      const { rerender } = render(<Part value={20} aria-label="Upload" />, { wrapper: StrictMode });
      rerender(<Part value={60} aria-label="Upload" />);
      expect(root()).toHaveAttribute('aria-valuenow', '60');
    });
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});

describe('ProgressBar name', () => {
  it('comes from a Progress.Label child', async () => {
    render(
      <ProgressBar value={30}>
        <Progress.Label>Upload</Progress.Label>
      </ProgressBar>,
    );
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });
});

describe('ProgressCircle caption', () => {
  it('describes the progressbar, after what the caller says', () => {
    render(
      <>
        <p id="size">41 of 50 GB</p>
        <ProgressCircle value={82} caption="used" aria-describedby="size" aria-label="Storage" />
      </>,
    );
    expect(screen.getByRole('progressbar')).toHaveAccessibleDescription('41 of 50 GB used');
  });

  it.each([undefined, null, false, ''])('adds nothing for %j', (caption) => {
    render(<ProgressCircle caption={caption} aria-label="Storage" />);
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-describedby');
  });

  it('follows a caption that changes, goes and comes back', async () => {
    const ring = (caption?: string) => <ProgressCircle caption={caption} aria-label="Storage" />;
    const { rerender } = render(ring('used'));
    rerender(ring('full'));
    await waitFor(() => expect(root()).toHaveTextContent('0%full'));
    expect(root()).toHaveAccessibleDescription('full');
    rerender(ring());
    await waitFor(() => expect(root()).not.toHaveTextContent('full'));
    expect(root()).not.toHaveAttribute('aria-describedby');
    rerender(ring('used'));
    await waitFor(() => expect(root()).toHaveAccessibleDescription('used'));
  });

  it('takes no children, which would squeeze the ring', () => {
    // @ts-expect-error `caption` is the one thing that goes in the ring.
    const props: ProgressCircleProps = { children: 'Upload' };
    expect(props).toBeDefined();
  });

  const root = () => screen.getByRole('progressbar');

  it('shows a 0', () => {
    render(<ProgressCircle caption={0} aria-label="Storage" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibleDescription('0');
  });
});

describe('ProgressCircle figure', () => {
  const root = () => screen.getByRole('progressbar');

  it('is written as aria-valuetext is, in the locale asked for', () => {
    render(<ProgressCircle value={25} locale="de-DE" aria-label="Upload" />);
    expect(root().getAttribute('aria-valuetext')).toBe('25\u00a0%');
    expect(root().textContent).toContain('25\u00a0%');
  });

  it('shows the value in the format asked for', () => {
    const format: Intl.NumberFormatOptions = { style: 'unit', unit: 'gigabyte' };
    render(<ProgressCircle value={41} max={50} format={format} aria-label="Storage" />);
    expect(root()).toHaveTextContent('41 GB');
    expect(root()).toHaveAttribute('aria-valuetext', '41 GB');
  });

  it('draws a new arc for a new size, so it does not sweep to it', () => {
    const { rerender } = render(<ProgressCircle value={25} aria-label="Upload" />);
    const before = root().querySelector('[data-arc]');
    rerender(<ProgressCircle value={25} size="lg" aria-label="Upload" />);
    expect(root().querySelector('[data-arc]')).not.toBe(before);
  });

  it('is in the server markup', () => {
    const html = renderToString(<ProgressCircle value={25} aria-label="Upload" />);
    expect(html).toContain('>25%</span>');
  });

  describe('while the arc moves', () => {
    let offset = 0;
    let moving = false;

    afterEach(() => {
      vi.restoreAllMocks();
      delete (Element.prototype as Partial<Element>).getAnimations;
    });

    // jsdom has no transitions: stand in for the arc's.
    function fakeArc() {
      Element.prototype.getAnimations = () =>
        moving ? [{ transitionProperty: 'stroke-dashoffset' } as unknown as Animation] : [];
      const real = window.getComputedStyle.bind(window);
      vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) =>
        element.hasAttribute('data-arc')
          ? ({ strokeDashoffset: `${offset}px` } as CSSStyleDeclaration)
          : real(element, pseudo),
      );
    }

    const length = () =>
      Number(root().querySelector('[data-arc]')!.getAttribute('stroke-dasharray'));

    it('reads the figure off it, then settles on the value', async () => {
      moving = false;
      fakeArc();
      const { rerender } = render(<ProgressCircle value={25} aria-label="Upload" />);
      moving = true;
      offset = length() * 0.6;
      rerender(<ProgressCircle value={75} aria-label="Upload" />);
      await waitFor(() => expect(root()).toHaveTextContent('40%'));
      expect(root()).toHaveAttribute('aria-valuenow', '75');
      offset = length() * 0.3;
      await waitFor(() => expect(root()).toHaveTextContent('70%'));
      moving = false;
      await waitFor(() => expect(root()).toHaveTextContent('75%'));
    });

    it('never writes a negative zero', async () => {
      moving = false;
      fakeArc();
      const { rerender } = render(<ProgressCircle value={25} aria-label="Upload" />);
      moving = true;
      // Engines round the computed offset a hair past the length of the ring.
      offset = length() + 0.001;
      rerender(<ProgressCircle value={0} aria-label="Upload" />);
      await waitFor(() => expect(root()).toHaveTextContent('0%'));
      expect(root().textContent).not.toContain('-');
    });

    it('keeps the decimals of the value on the way', async () => {
      moving = false;
      fakeArc();
      const format: Intl.NumberFormatOptions = { style: 'unit', unit: 'gigabyte' };
      const { rerender } = render(
        <ProgressCircle value={0} max={50} format={format} aria-label="Storage" />,
      );
      moving = true;
      offset = length() * (2 / 3);
      rerender(<ProgressCircle value={41} max={50} format={format} aria-label="Storage" />);
      await waitFor(() => expect(root()).toHaveTextContent('17 GB'));
    });

    it('counts from the value on show when the range changes too', async () => {
      moving = false;
      fakeArc();
      const format: Intl.NumberFormatOptions = { style: 'unit', unit: 'gigabyte' };
      const ring = (value: number, max: number) => (
        <ProgressCircle value={value} max={max} format={format} aria-label="Storage" />
      );
      const { rerender } = render(ring(41, 50));
      moving = true;
      // A quarter of the way from 82% to 5%.
      offset = length() * (1 - 0.6275);
      rerender(ring(10, 200));
      // Not 126 GB, the share of the new range.
      await waitFor(() => expect(root()).toHaveTextContent('33 GB'));
    });

    it('keeps the value when only the range changes', async () => {
      moving = false;
      fakeArc();
      const format: Intl.NumberFormatOptions = { style: 'unit', unit: 'gigabyte' };
      const ring = (max: number) => (
        <ProgressCircle value={41} max={max} format={format} aria-label="Storage" />
      );
      const { rerender } = render(ring(50));
      moving = true;
      offset = length() * (1 - 0.6);
      rerender(ring(100));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(root()).toHaveTextContent('41 GB');
    });

    it('stops following when it is unmounted', () => {
      moving = false;
      fakeArc();
      const { rerender, unmount } = render(<ProgressCircle value={25} aria-label="Upload" />);
      moving = true;
      offset = length();
      const cancel = vi.spyOn(window, 'cancelAnimationFrame');
      rerender(<ProgressCircle value={75} aria-label="Upload" />);
      unmount();
      expect(cancel).toHaveBeenCalled();
    });
  });
});
