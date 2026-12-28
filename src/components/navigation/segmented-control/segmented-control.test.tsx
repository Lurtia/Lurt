import { DirectionProvider } from '@base-ui/react/direction-provider';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sun } from 'lucide-react';
import { createRef, StrictMode, type FormEvent } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import * as stories from './segmented-control.stories';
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

describe('SegmentedControl keyboard', () => {
  it('selects the first and last enabled segment with Home and End', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    // Year, the last, is disabled.
    expect(segment('Month')).toHaveFocus();
    expect(segment('Month')).toBeChecked();
    await userEvent.keyboard('{Home}');
    expect(segment('Day')).toHaveFocus();
    expect(segment('Day')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['month', 'day']);
  });

  it('keeps Home and End with a modifier, or taken by the caller, to the page', async () => {
    const onKeyDown = vi.fn((event: { key: string; preventDefault: () => void }) => {
      if (event.key === 'End') event.preventDefault();
    });
    render(<Example onKeyDown={onKeyDown} />);
    await userEvent.tab();
    await userEvent.keyboard('{Control>}{Home}{/Control}{End}');
    expect(segment('Week')).toBeChecked();
    expect(onKeyDown).toHaveBeenCalled();
  });

  it('reverses the arrows right to left', async () => {
    render(
      <DirectionProvider direction="rtl">
        <Example />
      </DirectionProvider>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(segment('Day')).toBeChecked();
  });

  it('wraps around and skips what is disabled', async () => {
    render(<Example defaultValue="month" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(segment('Day')).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    expect(segment('Month')).toBeChecked();
  });

  it('can be reached when the selected segment is disabled', async () => {
    render(<Example defaultValue="year" />);
    await userEvent.tab();
    expect(segment('Day')).toHaveFocus();
  });

  it('hands focus on when the focused segment is removed', async () => {
    const Periods = ({ day }: { day: boolean }) => (
      <SegmentedControl aria-label="Period" defaultValue="day">
        {day ? <Segment value="day">Day</Segment> : null}
        <Segment value="week">Week</Segment>
      </SegmentedControl>
    );
    const { rerender } = render(<Periods day />);
    await userEvent.tab();
    rerender(<Periods day={false} />);
    await waitFor(() => expect(segment('Week')).toHaveFocus());
  });
});

describe('SegmentedControl value', () => {
  it('starts empty without a value and takes the first choice', async () => {
    render(<Example defaultValue={undefined} />);
    expect(screen.getAllByRole('radio').filter((item) => item.ariaChecked === 'true')).toEqual([]);
    await userEvent.click(segment('Month'));
    expect(segment('Month')).toBeChecked();
  });

  it('keeps the selection when a change is canceled', async () => {
    render(<Example onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(segment('Day'));
    expect(segment('Week')).toBeChecked();
  });

  it('survives fast changes in Strict Mode', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    for (const name of ['Day', 'Month', 'Day', 'Week']) await userEvent.click(segment(name));
    await userEvent.dblClick(segment('Month'));
    expect(segment('Month')).toBeChecked();
  });

  it('cannot be changed when disabled or read-only', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Example disabled onValueChange={onValueChange} />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(segment('Day'));
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    rerender(<Example readOnly onValueChange={onValueChange} />);
    await userEvent.click(segment('Day'));
    await userEvent.tab();
    await userEvent.keyboard('{Home}');
    expect(segment('Week')).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl in a form', () => {
  const data = (form: HTMLFormElement) => [...new FormData(form)].join(';');
  const Form = ({
    value,
    onSubmit,
    onReset,
  }: {
    value?: string;
    onSubmit?: (event: FormEvent) => void;
    onReset?: (event: FormEvent) => void;
  }) => (
    <form aria-label="Plan" onSubmit={onSubmit} onReset={onReset}>
      <Example name="period" value={value} onValueChange={() => {}} />
      <SegmentedControl name="plan" required aria-label="Plan">
        <Segment value="free">Free</Segment>
        <Segment value="pro">Pro</Segment>
      </SegmentedControl>
      <button type="reset">Reset</button>
    </form>
  );

  it('submits under its name and requires a choice', async () => {
    render(<Form />);
    const form = screen.getByRole<HTMLFormElement>('form');
    expect(data(form)).toBe('period,week');
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(segment('Pro'));
    expect(form.checkValidity()).toBe(true);
    expect(data(form)).toBe('period,week;plan,pro');
  });

  it('returns to its default when the form is reset', async () => {
    render(<Form />);
    await userEvent.click(segment('Day'));
    await userEvent.click(segment('Pro'));
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(segment('Week')).toBeChecked());
    expect(segment('Pro')).not.toBeChecked();
    expect(data(screen.getByRole('form'))).toBe('period,week');
  });

  it('returns to the default it has by then, as after a save', async () => {
    const Saved = ({ saved }: { saved: string }) => (
      <form aria-label="Plan">
        <Example name="period" defaultValue={saved} />
        <button type="reset">Reset</button>
      </form>
    );
    const { rerender } = render(<Saved saved="week" />);
    await userEvent.click(segment('Day'));
    rerender(<Saved saved="month" />);
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(segment('Month')).toBeChecked());
    expect(data(screen.getByRole('form'))).toBe('period,month');
  });

  it('stays controlled through a reset, and submits what it shows', async () => {
    const { rerender } = render(<Form value="week" />);
    rerender(<Form value="month" />);
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await act(() => new Promise((resolve) => setTimeout(resolve)));
    expect(segment('Month')).toBeChecked();
    expect(data(screen.getByRole('form'))).toBe('period,month');
  });

  it('is left alone when the reset is canceled', async () => {
    render(<Form onReset={(event) => event.preventDefault()} />);
    await userEvent.click(segment('Day'));
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await act(() => new Promise((resolve) => setTimeout(resolve)));
    expect(segment('Day')).toBeChecked();
  });
});

describe('SegmentedControl forwarding', () => {
  it('passes refs, classes, attributes and handlers to the elements', async () => {
    const track = createRef<HTMLDivElement>();
    const day = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const onSegmentClick = vi.fn();
    render(
      <SegmentedControl
        ref={track}
        aria-label="Period"
        aria-describedby="hint"
        className="extra"
        style={{ margin: 3 }}
        id="period"
        data-testid="track"
        onClick={onClick}
      >
        <Segment
          ref={day}
          value="day"
          className="mine"
          style={{ order: 1 }}
          data-testid="day"
          onClick={onSegmentClick}
        >
          Day
        </Segment>
      </SegmentedControl>,
    );
    expect(track.current).toBe(screen.getByTestId('track'));
    expect(track.current).toHaveClass('extra', 'relative');
    expect(track.current).toHaveStyle({ margin: '3px' });
    expect(track.current).toHaveAttribute('id', 'period');
    expect(track.current).toHaveAttribute('aria-describedby', 'hint');
    expect(day.current).toBe(screen.getByTestId('day'));
    expect(day.current).toHaveClass('mine', 'relative');
    expect(day.current).toHaveStyle({ order: '1' });
    await userEvent.click(segment('Day'));
    expect(segment('Day')).toBeChecked();
    expect(onSegmentClick).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalled();
  });
});

describe('SegmentedControl content and accessibility', () => {
  it('gives a text label a box that can narrow, and leaves other content alone', () => {
    render(
      <SegmentedControl aria-label="Count" defaultValue="a">
        <Segment value="a">{3} items</Segment>
        <Segment value="b">
          <b>Bold</b>
        </Segment>
        <Segment value="c" icon={<Sun />} aria-label="Light" />
      </SegmentedControl>,
    );
    expect(segment('3 items').querySelector('.min-w-0')).toHaveTextContent('3 items');
    expect(segment('Bold').firstElementChild?.tagName).toBe('B');
    expect(segment('Light').querySelectorAll(':scope > *')).toHaveLength(1);
  });

  it('renders without segments', () => {
    render(<SegmentedControl aria-label="Nothing" />);
    expect(screen.getByRole('radiogroup')).toBeEmptyDOMElement();
  });

  it('takes hundreds of segments as one tab stop', async () => {
    render(
      <SegmentedControl aria-label="Day" defaultValue="200">
        {Array.from({ length: 300 }, (_, index) => (
          <Segment key={index} value={String(index)}>
            {index}
          </Segment>
        ))}
      </SegmentedControl>,
    );
    await userEvent.tab();
    expect(segment('200')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(segment('299')).toBeChecked();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible with nothing selected and when disabled', async () => {
    render(<Example defaultValue={undefined} disabled />);
    await expectNoA11yViolations();
  });
});

// jsdom has neither layout nor Web Animations: give it enough of both to see
// which segments are animated and what is left behind. Frames are in the e2e.
describe('SegmentedControl segments that come and go', () => {
  let animated: Element[];
  let finish: () => void;

  beforeEach(() => {
    animated = [];
    const finished: (() => void)[] = [];
    finish = () => finished.splice(0).forEach((done) => done());
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);
    HTMLElement.prototype.animate = function (this: HTMLElement) {
      animated.push(this);
      return {
        finished: new Promise<void>((done) => finished.push(done)),
        cancel: () => {},
      } as unknown as Animation;
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  });

  const Growing = ({ extra }: { extra?: boolean }) => (
    <StrictMode>
      <SegmentedControl aria-label="Period" defaultValue="week">
        {extra ? (
          <Segment value="hour" id="hour">
            Hour
          </Segment>
        ) : null}
        <Segment value="week">Week</Segment>
      </SegmentedControl>
    </StrictMode>
  );

  const copies = () => document.querySelectorAll('[data-leaving]');

  it('animates the ones added later, not the first ones', () => {
    const view = render(<Growing />);
    expect(animated.filter((element) => element.matches('[role=radio]'))).toEqual([]);
    view.rerender(<Growing extra />);
    expect(animated).toContain(segment('Hour'));
    expect(copies()).toHaveLength(0);
  });

  it('removes the radio at once, and its copy when that has faded', async () => {
    const view = render(<Growing extra />);
    await act(async () => view.rerender(<Growing />));
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(copies()).toHaveLength(1);
    expect(copies()[0]).toHaveAttribute('aria-hidden', 'true');
    expect(copies()[0]).not.toHaveAttribute('id');
    await act(async () => finish());
    expect(copies()).toHaveLength(0);
  });

  it('keeps one of a segment that comes back before it has gone', async () => {
    const view = render(<Growing extra />);
    await act(async () => view.rerender(<Growing />));
    await act(async () => view.rerender(<Growing extra />));
    expect(copies()).toHaveLength(0);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });
});

describe('SegmentedControl on the server', () => {
  it('shows the selection before there is a pill, and hydrates', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Example />);
    // White text needs its fill from the start.
    expect(segment('Week')).toHaveClass('data-checked:bg-accent');
    expect(segment('Week')).toBeChecked();
    const onError = vi.spyOn(console, 'error');
    const root = await act(async () => hydrateRoot(container, <Example />));
    expect(onError).not.toHaveBeenCalled();
    await userEvent.click(segment('Day'));
    expect(segment('Day')).toBeChecked();
    act(() => root.unmount());
    container.remove();
    onError.mockRestore();
  });
});
