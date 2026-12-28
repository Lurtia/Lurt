import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { Slider } from './slider';
import * as stories from './slider.stories';

const thumb = () => screen.getByRole('slider') as HTMLInputElement;
const thumbs = () => screen.getAllByRole('slider') as HTMLInputElement[];
const values = () => thumbs().map((input) => Number(input.value));

describe('Slider', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('semantics', () => {
    it('is a slider with its value and limits', () => {
      render(<Slider aria-label="Volume" min={10} max={90} defaultValue={30} />);
      expect(thumb()).toHaveAccessibleName('Volume');
      expect(thumb()).toHaveValue('30');
      expect(thumb()).toHaveAttribute('min', '10');
      expect(thumb()).toHaveAttribute('max', '90');
    });

    it('starts at the lowest value when nothing else is said', () => {
      render(<Slider aria-label="Volume" min={10} />);
      expect(thumb()).toHaveValue('10');
    });

    it('takes the name of its label and the description of its helper', async () => {
      const { container } = render(<Slider label="Volume" helper="Of the player." />);
      expect(thumb()).toHaveAccessibleName('Volume');
      expect(thumb()).toHaveAccessibleDescription('Of the player.');
      await expectNoA11yViolations(container);
    });

    it('names both ends of a range after the slider', async () => {
      const { container } = render(<Slider label="Price" defaultValue={[20, 60]} />);
      expect(thumbs()[0]).toHaveAccessibleName('Price Minimum');
      expect(thumbs()[1]).toHaveAccessibleName('Price Maximum');
      await expectNoA11yViolations(container);
    });

    it('names the ends from aria-label and from words of your own', () => {
      render(<Slider aria-label="Hours" defaultValue={[9, 17]} thumbLabels={['From', 'To']} />);
      expect(thumbs()[0]).toHaveAccessibleName('Hours From');
      expect(thumbs()[1]).toHaveAccessibleName('Hours To');
    });

    it('takes its name from another element', () => {
      render(
        <>
          <span id="name">Opening hours</span>
          <Slider aria-labelledby="name" defaultValue={[9, 17]} />
        </>,
      );
      expect(thumbs()[0]).toHaveAccessibleName('Opening hours Minimum');
    });

    it('joins a Field, with one thumb and with two', () => {
      render(
        <>
          <Field label="Priority" description="Higher goes first.">
            <Slider />
          </Field>
          <Field label="Budget">
            <Slider defaultValue={[20, 60]} />
          </Field>
        </>,
      );
      const [priority, low, high] = thumbs();
      expect(priority).toHaveAccessibleName('Priority');
      expect(priority).toHaveAccessibleDescription('Higher goes first.');
      expect(low).toHaveAccessibleName('Budget Minimum');
      expect(high).toHaveAccessibleName('Budget Maximum');
    });

    it('reads the value as formatValue writes it', () => {
      render(
        <Slider
          aria-label="Price"
          showValue
          defaultValue={[20, 60]}
          formatValue={(value) => `$${value}`}
        />,
      );
      expect(thumbs()[0]).toHaveAttribute('aria-valuetext', '$20');
      expect(thumbs()[1]).toHaveAttribute('aria-valuetext', '$60');
      expect(screen.getByRole('status')).toHaveTextContent('$20 – $60');
    });

    it('writes the value as format says', () => {
      render(
        <Slider
          aria-label="Volume"
          showValue
          locale="en-US"
          defaultValue={30}
          format={{ style: 'unit', unit: 'percent' }}
        />,
      );
      expect(screen.getByRole('status')).toHaveTextContent('30%');
    });

    it('keeps the labels of the scale from being read', () => {
      const { container } = render(<Slider aria-label="Volume" scale={['Min', 'Max']} />);
      expect(container.querySelector('[data-slider-scale]')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('the keys', () => {
    it('steps with the arrows, pages with Page Up and Down and goes to the ends', async () => {
      const user = userEvent.setup();
      render(<Slider aria-label="Volume" defaultValue={50} step={5} largeStep={20} />);
      await user.tab();
      expect(thumb()).toHaveFocus();
      for (const [key, value] of [
        ['{ArrowRight}', '55'],
        ['{ArrowUp}', '60'],
        ['{ArrowLeft}', '55'],
        ['{ArrowDown}', '50'],
        ['{PageUp}', '70'],
        ['{PageDown}', '50'],
        ['{End}', '100'],
        ['{Home}', '0'],
      ] as const) {
        await user.keyboard(key);
        expect(thumb(), key).toHaveValue(value);
      }
    });

    it('takes each end of a range in turn and keeps them apart', async () => {
      const user = userEvent.setup();
      render(<Slider label="Price" defaultValue={[40, 60]} minStepsBetweenValues={10} />);
      await user.tab();
      await user.keyboard('{End}');
      expect(values()).toEqual([50, 60]);
      await user.tab();
      expect(thumbs()[1]).toHaveFocus();
      await user.keyboard('{Home}');
      expect(values()).toEqual([50, 60]);
      await user.keyboard('{End}');
      expect(values()).toEqual([50, 100]);
    });
  });

  describe('the value', () => {
    it('tells of every change and of the value that is settled on', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      render(
        <Slider
          aria-label="Volume"
          defaultValue={50}
          onValueChange={onValueChange}
          onValueCommitted={onValueCommitted}
        />,
      );
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(onValueChange).toHaveBeenLastCalledWith(51, expect.anything());
      expect(onValueCommitted).toHaveBeenLastCalledWith(51, expect.anything());
    });

    it('stays where a controlled value holds it', async () => {
      const user = userEvent.setup();
      render(<Slider aria-label="Volume" value={50} onValueChange={() => {}} />);
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(thumb()).toHaveValue('50');
    });

    it('follows a controlled value', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [value, setValue] = useState<readonly number[]>([20, 60]);
        return (
          <>
            <Slider label="Price" showValue value={value} onValueChange={setValue} />
            <button type="button" onClick={() => setValue([30, 90])}>
              Widen
            </button>
          </>
        );
      }
      render(<Controlled />);
      await user.click(screen.getByRole('button', { name: 'Widen' }));
      expect(values()).toEqual([30, 90]);
      expect(screen.getByRole('status')).toHaveTextContent('30 – 90');
    });

    it('does not move when the change is called off', async () => {
      const user = userEvent.setup();
      render(
        <Slider
          aria-label="Volume"
          defaultValue={50}
          onValueChange={(_, details) => details.cancel()}
        />,
      );
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(thumb()).toHaveValue('50');
    });

    it('cannot be moved or reached when disabled', async () => {
      const user = userEvent.setup();
      render(
        <>
          <Slider label="Volume" disabled defaultValue={50} />
          <button type="button">After</button>
        </>,
      );
      expect(thumb()).toBeDisabled();
      await user.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('is disabled by its Field', () => {
      render(
        <Field label="Volume" disabled>
          <Slider />
        </Field>,
      );
      expect(thumb()).toBeDisabled();
    });

    it('is disabled by a fieldset around it, as long as that lasts', async () => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(0, 0, 100, 28),
      );
      const onValueChange = vi.fn();
      const example = (disabled: boolean) => (
        <fieldset disabled={disabled}>
          <Slider label="Volume" defaultValue={50} onValueChange={onValueChange} />
        </fieldset>
      );
      const { rerender } = render(example(true));
      // The track is no form control, which the fieldset would disable by itself.
      const track = () => document.querySelector('[data-slider-fill]')!.parentElement!;
      const press = () => fireEvent.pointerDown(track(), { button: 0, clientX: 80, clientY: 14 });
      press();
      expect(onValueChange).not.toHaveBeenCalled();
      rerender(example(false));
      await vi.waitFor(() => expect(track()).not.toHaveAttribute('data-disabled'));
      press();
      expect(onValueChange).toHaveBeenCalledOnce();
      vi.restoreAllMocks();
    });
  });

  describe('forms', () => {
    const sent = () => new FormData(document.querySelector('form')!);

    it('sends one value, or one for each end', () => {
      render(
        <form>
          <Slider aria-label="Volume" name="volume" defaultValue={30} />
          <Slider aria-label="Price" name="price" defaultValue={[10, 90]} />
          <Field label="Priority">
            <Slider name="priority" defaultValue={2} />
          </Field>
        </form>,
      );
      expect(sent().get('volume')).toBe('30');
      expect(sent().getAll('price')).toEqual(['10', '90']);
      expect(sent().get('priority')).toBe('2');
    });

    it('goes back to its default when the form is reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <Slider aria-label="Price" defaultValue={[10, 90]} />
          <button type="reset">Reset</button>
        </form>,
      );
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(values()).toEqual([11, 90]);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await vi.waitFor(() => expect(values()).toEqual([10, 90]));
    });

    it('hands its value to a Form and shows the error of its name', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      const { rerender } = render(
        <Form onFormSubmit={onFormSubmit}>
          <Slider label="Seats" name="seats" defaultValue={5} />
          <button type="submit">Send</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).toHaveBeenLastCalledWith({ seats: 5 }, expect.anything());
      rerender(
        <Form errors={{ seats: 'Too many.' }}>
          <Slider label="Seats" name="seats" defaultValue={30} />
          <button type="submit">Send</button>
        </Form>,
      );
      expect(await screen.findByText('Too many.')).toBeVisible();
      expect(thumb()).toHaveAttribute('aria-invalid', 'true');
      expect(thumb()).toHaveAccessibleDescription('Too many.');
    });
  });

  it('forwards the ref, the class and other props to the outermost element', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Slider ref={ref} aria-label="Volume" className="w-40" data-testid="volume" />,
    );
    expect(screen.getByTestId('volume')).toBe(ref.current);
    expect(container.querySelector('.w-40')).toContainElement(ref.current);
  });

  it('works in Strict Mode', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Slider label="Price" defaultValue={[20, 60]} />
      </StrictMode>,
    );
    expect(thumbs()[0]).toHaveAccessibleName('Price Minimum');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(values()).toEqual([21, 60]);
  });
});
