import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Carousel, type CarouselProps } from './carousel';
import { CarouselSlide } from './carousel-slide';
import * as stories from './carousel.stories';

// Of the definition of done (docs/quality.md), these do not apply: there is no
// popup, so no Escape, focus trap or return; nothing is a form control, loads or
// has an error; it has no disabled state of its own. jsdom has no layout: swipe,
// wheel over distances, sizes and motion are in carousel.e2e.ts.

const Example = ({
  names = ['One', 'Two', 'Three'],
  ...props
}: CarouselProps & { names?: string[] }) => (
  <Carousel aria-label="Highlights" {...props}>
    {names.map((name) => (
      <CarouselSlide key={name} data-testid={name} thumbnail={<span>{name[0]}</span>}>
        {name}
        <a href={`#${name}`}>Read {name}</a>
      </CarouselSlide>
    ))}
  </Carousel>
);

const region = () => screen.getByRole('region', { name: 'Highlights' });
const slides = () => within(region()).getAllByRole('group', { name: / of |Intro/ });
const current = () => region().querySelector('[data-carousel-slide][data-current]')!.textContent;
const previous = () => screen.getByRole('button', { name: 'Previous slide' });
const next = () => screen.getByRole('button', { name: 'Next slide' });
const pick = (slide: number) => screen.getByRole('button', { name: `Go to slide ${slide}` });
const viewport = () => screen.getByRole('group', { name: 'Slides' });
const status = () => region().querySelector('[aria-live]')!;

describe('Carousel', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named carousel of slides that say where they are', async () => {
    render(<Example />);
    expect(region()).toHaveAttribute('aria-roledescription', 'carousel');
    expect(slides()).toHaveLength(3);
    expect(slides()[1]).toHaveAttribute('aria-roledescription', 'slide');
    expect(slides()[1]).toHaveAccessibleName('2 of 3');
    expect(current()).toContain('One');
    await expectNoA11yViolations();
  });

  it('keeps the slides not shown out of reach', () => {
    render(<Example />);
    expect(screen.getByTestId('One')).toHaveProperty('inert', false);
    expect(screen.getByTestId('Two')).toHaveProperty('inert', true);
  });

  it('moves with the arrows, which say when there is nowhere to go', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    expect(previous()).toHaveAttribute('aria-disabled', 'true');
    expect(status()).toHaveTextContent('');
    await userEvent.click(next());
    expect(current()).toContain('Two');
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(status()).toHaveTextContent('2 of 3');
    await userEvent.click(next());
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    expect(next()).toHaveFocus();
    await userEvent.click(next());
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('moves with the arrow keys, Home and End, and mirrors right to left', async () => {
    const { unmount } = render(<Example />);
    viewport().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(current()).toContain('Two');
    await userEvent.keyboard('{End}');
    expect(current()).toContain('Three');
    await userEvent.keyboard('{Home}');
    expect(current()).toContain('One');
    await userEvent.keyboard('{ArrowLeft}');
    expect(current()).toContain('One');
    unmount();
    render(<Example style={{ direction: 'rtl' }} />);
    viewport().style.direction = 'rtl';
    viewport().focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(current()).toContain('Two');
  });

  it('leaves the arrow keys of a field in a slide alone', async () => {
    render(
      <Carousel aria-label="Highlights">
        <CarouselSlide key="form">
          <input aria-label="Name" />
        </CarouselSlide>
        <CarouselSlide key="other">Other</CarouselSlide>
      </Carousel>,
    );
    screen.getByRole('textbox').focus();
    await userEvent.keyboard('{ArrowRight}{End}');
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(status()).toHaveTextContent('');
  });

  it('picks a slide from its bars, which are one Tab stop', async () => {
    render(<Example indicator="bars" />);
    expect(pick(1)).toHaveAttribute('aria-current', 'true');
    expect(pick(1)).toHaveAttribute('tabindex', '0');
    expect(pick(2)).toHaveAttribute('tabindex', '-1');
    await userEvent.click(pick(3));
    expect(current()).toContain('Three');
    await userEvent.keyboard('{ArrowLeft}');
    expect(current()).toContain('Two');
    expect(pick(2)).toHaveFocus();
  });

  it('has dots that only show where one is beside arrows, and pick without them', async () => {
    const { rerender } = render(<Example />);
    expect(screen.queryByRole('button', { name: 'Go to slide 2' })).not.toBeInTheDocument();
    expect(region().querySelector('[data-carousel-indicator=dots]')).toHaveAttribute('aria-hidden');
    rerender(<Example arrows={false} />);
    await userEvent.click(pick(2));
    expect(current()).toContain('Two');
  });

  it('counts, and takes thumbnails, in a gallery', async () => {
    render(<Example variant="gallery" />);
    expect(screen.queryByRole('button', { name: 'Next slide' })).not.toBeInTheDocument();
    expect(region().querySelector('[data-carousel-indicator=counter]')).toHaveTextContent('1 / 3');
    expect(pick(2)).toHaveTextContent('T');
    await userEvent.click(pick(2));
    expect(current()).toContain('Two');
    expect(pick(2)).toHaveAttribute('aria-current', 'true');
    await expectNoA11yViolations();
  });

  it('follows a controlling parent, and stays put when it refuses', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value={1} onValueChange={onValueChange} />);
    expect(current()).toContain('Two');
    await userEvent.click(next());
    expect(onValueChange).toHaveBeenLastCalledWith(2);
    expect(current()).toContain('Two');
    rerender(<Example value={2} onValueChange={onValueChange} />);
    expect(current()).toContain('Three');
    rerender(<Example value={9} onValueChange={onValueChange} />);
    expect(current()).toContain('Three');
  });

  it('starts at its default value', () => {
    render(<Example defaultValue={2} />);
    expect(current()).toContain('Three');
  });

  it('keeps the slide shown as others come and go before it', async () => {
    const { rerender } = render(<Example defaultValue={1} />);
    rerender(<Example names={['Zero', 'One', 'Two', 'Three']} defaultValue={1} />);
    expect(current()).toContain('Two');
    expect(slides()[2]).toHaveAccessibleName('3 of 4');
    rerender(<Example names={['Two', 'Three']} />);
    expect(current()).toContain('Two');
    await waitFor(() => expect(screen.queryByTestId('One')).not.toBeInTheDocument());
  });

  it('shows the next slide when the one shown goes, and the last one at the end', async () => {
    const { rerender } = render(<Example defaultValue={1} />);
    rerender(<Example names={['One', 'Three']} />);
    expect(current()).toContain('Three');
    rerender(<Example names={['One']} />);
    expect(current()).toContain('One');
  });

  it('gives focus to the slides area when a slide with focus is left', () => {
    const { rerender } = render(<Example value={0} />);
    screen.getByRole('link', { name: 'Read One' }).focus();
    rerender(<Example value={1} />);
    expect(viewport()).toHaveFocus();
  });

  it('copes with one slide and with none', () => {
    const { rerender } = render(<Example names={['One']} />);
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    expect(region().querySelector('.motion-fold')).toHaveAttribute('data-collapsed');
    rerender(<Example names={[]} />);
    expect(viewport()).toBeInTheDocument();
  });

  it('takes labels for translation', () => {
    render(
      <Example
        indicator="bars"
        previousLabel="Wstecz"
        nextLabel="Dalej"
        pickerLabel="Wybierz"
        slidesLabel="Slajdy"
        roleDescription="karuzela"
        slideRoleDescription="slajd"
        slideLabel={(slide, count) => `${slide} z ${count}`}
        goToLabel={(slide) => `Slajd ${slide}`}
      />,
    );
    for (const name of ['Wstecz', 'Dalej', 'Slajd 2']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('group', { name: 'Wybierz' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Slajdy' })).toBeInTheDocument();
    expect(region()).toHaveAttribute('aria-roledescription', 'karuzela');
    expect(screen.getByRole('group', { name: '1 z 3' })).toHaveAttribute(
      'aria-roledescription',
      'slajd',
    );
  });

  it('forwards refs, props and handlers, and names a slide as told', () => {
    const ref = createRef<HTMLDivElement>();
    const slide = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <Carousel aria-label="Highlights" ref={ref} className="custom" onKeyDown={onKeyDown}>
        <CarouselSlide key="a" ref={slide} aria-label="Intro" className="in-a-slide">
          A
        </CarouselSlide>
      </Carousel>,
    );
    expect(ref.current).toBe(region());
    expect(ref.current).toHaveClass('custom');
    expect(slide.current).toHaveAccessibleName('Intro');
    expect(slide.current).toHaveClass('in-a-slide');
    fireEvent.keyDown(viewport(), { key: 'a' });
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('stays where it is when something in the slide shown is pressed', () => {
    render(<Example variant="peek" defaultValue={1} />);
    // As a key presses it: with no place, so left of the slide.
    fireEvent.click(screen.getByRole('link', { name: 'Read Two' }), { clientX: -1 });
    expect(current()).toContain('Two');
    fireEvent.click(viewport(), { clientX: -1 });
    expect(current()).toContain('One');
  });

  it('swipes a trackpad one slide at a time', () => {
    vi.useFakeTimers();
    render(<Example />);
    const wheel = (deltaX: number, deltaY = 0) =>
      act(() => {
        fireEvent.wheel(viewport(), { deltaX, deltaY });
      });
    wheel(10, 100);
    expect(current()).toContain('One');
    wheel(30);
    wheel(30);
    wheel(90);
    expect(current()).toContain('Two');
    act(() => vi.advanceTimersByTime(200));
    wheel(60);
    expect(current()).toContain('Three');
    vi.useRealTimers();
  });

  it('says a slide must be in a carousel', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CarouselSlide />)).toThrow('inside <Carousel>');
    error.mockRestore();
  });

  it('works in Strict Mode', async () => {
    function Growing() {
      const [names, setNames] = useState(['One', 'Two']);
      return (
        <>
          <button type="button" onClick={() => setNames(['Two'])}>
            Drop
          </button>
          <Example names={names} />
        </>
      );
    }
    render(
      <StrictMode>
        <Growing />
      </StrictMode>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Drop' }));
    await waitFor(() => expect(screen.queryByTestId('One')).not.toBeInTheDocument());
    expect(current()).toContain('Two');
  });
});

describe('Carousel dragged', () => {
  const drag = () => {
    const at = { pointerId: 1, button: 0, buttons: 1, clientY: 0 };
    fireEvent.pointerDown(viewport(), { ...at, clientX: 200 });
    fireEvent.pointerMove(viewport(), { ...at, clientX: 40 });
    fireEvent.pointerUp(viewport(), { ...at, clientX: 40 });
  };

  it('turns the page inside what takes arrow keys for itself', () => {
    render(
      <div role="grid">
        <div role="row">
          <div role="gridcell">
            <Example />
          </div>
        </div>
      </div>,
    );
    drag();
    expect(current()).toContain('Two');
  });
});

describe('Carousel in a shadow root', () => {
  it('gives focus to the slides area when a slide with focus is left', () => {
    const view = renderInShadow(<Example value={0} />);
    view.getByRole('link', { name: 'Read One' }).focus();
    view.rerender(<Example value={1} />);
    expect(hasFocus(view.getByRole('group', { name: 'Slides' }))).toBe(true);
  });
});
