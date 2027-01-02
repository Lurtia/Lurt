import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { NumberInput, type NumberInputProps } from './number-input';
import * as stories from './number-input.stories';

const box = () => screen.getByRole('spinbutton') as HTMLInputElement;
const plus = () => screen.getByRole('button', { name: 'Increase' });
const minus = () => screen.getByRole('button', { name: 'Decrease' });
const Quantity = (props: NumberInputProps) => (
  <NumberInput aria-label="Quantity" locale="en-US" {...props} />
);

describe('NumberInput', () => {
  afterEach(() => vi.useRealTimers());

  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('semantics', () => {
    it('is a spinbutton with its value and limits', () => {
      render(<Quantity defaultValue={3} min={1} max={9} />);
      expect(box()).toHaveValue('3');
      expect(box()).toHaveAttribute('aria-valuenow', '3');
      expect(box()).toHaveAttribute('aria-valuemin', '1');
      expect(box()).toHaveAttribute('aria-valuemax', '9');
      expect(box()).not.toHaveAttribute('aria-valuetext');
      expect(box()).not.toHaveAttribute('aria-roledescription');
    });

    it('has two buttons out of the tab order that control it', async () => {
      const user = userEvent.setup();
      render(
        <>
          <Quantity defaultValue={3} />
          <button type="button">After</button>
        </>,
      );
      for (const button of [minus(), plus()]) {
        expect(button).toHaveAttribute('tabindex', '-1');
        expect(button).toHaveAttribute('aria-controls', box().id);
        expect(button).toHaveAttribute('type', 'button');
      }
      await user.tab();
      expect(box()).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('lets the buttons be named', () => {
      render(<Quantity incrementLabel="More seats" decrementLabel="Fewer seats" />);
      expect(screen.getByRole('button', { name: 'More seats' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Fewer seats' })).toBeVisible();
    });

    it('takes the name of its label and the description of its helper', () => {
      render(<NumberInput label="Seats" helper="Up to 8." />);
      expect(box()).toHaveAccessibleName('Seats');
      expect(box()).toHaveAccessibleDescription('Up to 8.');
    });

    it('adds a description of your own to the helper', () => {
      render(
        <>
          <span id="note">Billed monthly.</span>
          <NumberInput label="Seats" helper="Up to 8." aria-describedby="note" />
        </>,
      );
      expect(box()).toHaveAccessibleDescription(/Billed monthly\./);
      expect(box()).toHaveAccessibleDescription(/Up to 8\./);
    });

    it('joins a Field: its name, description, disabled and validating', () => {
      const { rerender } = render(
        <Field label="Seats" description="People with access." status="validating">
          <NumberInput />
        </Field>,
      );
      expect(box()).toHaveAccessibleName('Seats');
      expect(box()).toHaveAccessibleDescription('People with access.');
      expect(box()).toHaveAttribute('aria-busy', 'true');
      rerender(
        <Field label="Seats" disabled>
          <NumberInput defaultValue={1} />
        </Field>,
      );
      expect(box()).toBeDisabled();
      expect(plus()).toHaveAttribute('aria-disabled', 'true');
    });

    it('shows an error in place of the helper', async () => {
      const { rerender } = render(<NumberInput label="Seats" helper="Up to 8." />);
      rerender(<NumberInput label="Seats" helper="Up to 8." error="Only 8 are left." />);
      expect(box()).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(screen.queryByText('Up to 8.')).toBeNull());
      expect(box()).toHaveAccessibleDescription('Only 8 are left.');
      await expectNoA11yViolations();
    });

    it('marks itself busy while loading', async () => {
      const { rerender } = render(<Quantity loading />);
      expect(box()).toHaveAttribute('aria-busy', 'true');
      expect(document.querySelector('[data-field-loading]')).not.toBeNull();
      await expectNoA11yViolations();
      rerender(<Quantity />);
      expect(box()).not.toHaveAttribute('aria-busy');
    });

    it('says the written value where it is more than the number', () => {
      render(
        <Quantity
          locale="de-DE"
          format={{ style: 'currency', currency: 'EUR' }}
          defaultValue={1249.5}
        />,
      );
      expect(box().value.replace(/\s/g, ' ')).toBe('1.249,50 €');
      expect(box()).toHaveAttribute('aria-valuenow', '1249.5');
      expect(box().getAttribute('aria-valuetext')?.replace(/\s/g, ' ')).toBe('1.249,50 €');
    });

    it('is empty without a value', async () => {
      render(<Quantity placeholder="0" />);
      expect(box()).toHaveValue('');
      expect(box()).not.toHaveAttribute('aria-valuenow');
      await expectNoA11yViolations();
    });
  });

  describe('keyboard', () => {
    const at = () => box().getAttribute('aria-valuenow');

    it('steps with the arrows, and farther with Shift and Page Up and Down', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={50} />);
      await user.tab();
      await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
      expect(at()).toBe('51');
      await user.keyboard('{Shift>}{ArrowUp}{/Shift}');
      expect(at()).toBe('61');
      await user.keyboard('{PageUp}{PageUp}');
      expect(at()).toBe('81');
      await user.keyboard('{PageDown}');
      expect(at()).toBe('71');
      expect(box()).toHaveValue('71');
    });

    it('takes its steps from the step', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Quantity defaultValue={50} step={5} />);
      await user.tab();
      await user.keyboard('{PageUp}');
      expect(at()).toBe('100');
      await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
      expect(at()).toBe('101');
      rerender(<Quantity defaultValue={50} step={0.5} />);
      await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
      expect(at()).toBe('101.05');
    });

    it('makes no fraction of a whole step', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={4} />);
      await user.tab();
      await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
      expect(at()).toBe('5');
    });

    it('goes to the limits with Home and End', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={5} min={2} max={8} />);
      await user.tab();
      await user.keyboard('{End}');
      expect(at()).toBe('8');
      await user.keyboard('{ArrowUp}{PageUp}');
      expect(at()).toBe('8');
      await user.keyboard('{Home}');
      expect(at()).toBe('2');
      await user.keyboard('{PageDown}');
      expect(at()).toBe('2');
    });

    it('tells a caller of each key once, and obeys preventDefault', async () => {
      const user = userEvent.setup();
      const onKeyDown = vi.fn((event: React.KeyboardEvent) => {
        if (event.key === 'PageDown') event.preventDefault();
      });
      const onValueCommitted = vi.fn();
      render(
        <Quantity defaultValue={50} onKeyDown={onKeyDown} onValueCommitted={onValueCommitted} />,
      );
      await user.tab();
      await user.keyboard('{PageUp}{PageDown}');
      expect(onKeyDown.mock.calls.map(([event]) => event.key)).toEqual(['PageUp', 'PageDown']);
      expect(at()).toBe('60');
      expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(60, expect.anything());
    });

    it('steps from what has been typed and not yet left', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={1} />);
      await user.tab();
      await user.keyboard('{Control>}a{/Control}40{PageUp}');
      expect(box()).toHaveValue('50');
    });
  });

  describe('typing', () => {
    it('reports numbers, pulls them into range and empties to null', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Quantity min={0} max={20} onValueChange={onValueChange} />);
      await user.type(box(), '50');
      expect(onValueChange).toHaveBeenLastCalledWith(20, expect.anything());
      await user.tab();
      expect(box()).toHaveValue('20');
      await user.clear(box());
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    });

    it('takes no letters, and writes the number out on leaving', async () => {
      const user = userEvent.setup();
      render(<Quantity />);
      await user.type(box(), '12a00');
      expect(box()).toHaveValue('1200');
      await user.tab();
      expect(box()).toHaveValue('1,200');
    });
  });

  describe('buttons', () => {
    it('step by a press', async () => {
      const user = userEvent.setup();
      const onValueCommitted = vi.fn();
      render(<Quantity defaultValue={5} onValueCommitted={onValueCommitted} />);
      await user.click(plus());
      expect(box()).toHaveValue('6');
      await user.click(minus());
      await user.click(minus());
      expect(box()).toHaveValue('4');
      expect(onValueCommitted).toHaveBeenCalledTimes(3);
    });

    it('rest at the limits and keep the focus they have', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={1} min={0} max={2} />);
      // As a screen reader puts it there.
      plus().focus();
      fireEvent.click(plus());
      expect(plus()).toHaveAttribute('aria-disabled', 'true');
      expect(plus()).not.toHaveAttribute('disabled');
      expect(plus()).toHaveFocus();
      fireEvent.click(plus());
      expect(box()).toHaveValue('2');
      await user.click(minus());
      expect(plus()).not.toHaveAttribute('aria-disabled', 'true');
    });

    it('repeat while held, up to the limit', () => {
      vi.useFakeTimers();
      render(<Quantity defaultValue={0} max={6} />);
      // A render between one tick and the next, as in a browser.
      const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
      fireEvent.pointerDown(plus(), { pointerType: 'mouse', button: 0 });
      pass(399);
      expect(box()).toHaveValue('1');
      pass(61);
      pass(60);
      pass(60);
      expect(box()).toHaveValue('4');
      for (let tick = 0; tick < 6; tick++) pass(60);
      expect(box()).toHaveValue('6');
      fireEvent.pointerUp(window);
    });

    it('do nothing when disabled or read-only', () => {
      const onValueChange = vi.fn();
      const { rerender } = render(
        <Quantity defaultValue={1} disabled onValueChange={onValueChange} />,
      );
      expect(box()).toBeDisabled();
      fireEvent.click(plus());
      rerender(<Quantity defaultValue={1} readOnly onValueChange={onValueChange} />);
      expect(box()).toHaveAttribute('readonly');
      expect(plus()).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(plus());
      fireEvent.keyDown(box(), { key: 'PageUp' });
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('control', () => {
    it('follows a controlled value', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [value, setValue] = useState<number | null>(2);
        return (
          <>
            <Quantity value={value} onValueChange={setValue} />
            <button type="button" onClick={() => setValue(null)}>
              Empty
            </button>
          </>
        );
      }
      render(<Controlled />);
      await user.click(plus());
      expect(box()).toHaveValue('3');
      await user.click(screen.getByRole('button', { name: 'Empty' }));
      expect(box()).toHaveValue('');
    });

    it('stays put when the parent refuses, or cancels', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Quantity value={2} />);
      await user.click(plus());
      expect(box()).toHaveValue('2');
      expect(box()).toHaveAttribute('aria-valuenow', '2');
      rerender(
        <Quantity
          key="canceled"
          defaultValue={2}
          onValueChange={(_, details) => details.cancel()}
        />,
      );
      await user.click(plus());
      expect(box()).toHaveValue('2');
    });

    it('works in Strict Mode', async () => {
      const user = userEvent.setup();
      render(
        <StrictMode>
          <Quantity defaultValue={1} />
        </StrictMode>,
      );
      await user.click(plus());
      expect(box()).toHaveValue('2');
    });
  });

  describe('forms', () => {
    const submitted = () => new FormData(document.querySelector('form')!).get('seats');

    it('submits the number under its name and resets to the first value', async () => {
      const user = userEvent.setup();
      const inputRef = createRef<HTMLInputElement>();
      render(
        <form>
          <Quantity name="seats" defaultValue={999} inputRef={inputRef} />
          <button type="reset">Reset</button>
        </form>,
      );
      expect(inputRef.current).toHaveAttribute('name', 'seats');
      await user.click(plus());
      expect(box()).toHaveValue('1,000');
      expect(submitted()).toBe('1000');
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(box()).toHaveValue('999'));
      expect(submitted()).toBe('999');
    });

    it('leaves a controlled value alone on a reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <Quantity name="seats" value={7} />
          <button type="reset">Reset</button>
        </form>,
      );
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await act(() => new Promise((done) => setTimeout(done, 5)));
      expect(box()).toHaveValue('7');
      expect(submitted()).toBe('7');
    });

    it('holds back an empty required form and takes the server errors of a Form', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      const { rerender } = render(
        <Form onFormSubmit={onFormSubmit}>
          <NumberInput label="Seats" name="seats" required />
          <button type="submit">Order</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Order' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(box()).toHaveAttribute('aria-invalid', 'true');
      expect(box()).toHaveFocus();
      await user.type(box(), '3');
      await user.click(screen.getByRole('button', { name: 'Order' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ seats: 3 }, expect.anything());
      rerender(
        <Form errors={{ seats: 'Sold out.' }}>
          <NumberInput label="Seats" name="seats" required />
        </Form>,
      );
      await waitFor(() => expect(box()).toHaveAccessibleDescription('Sold out.'));
    });
  });

  describe('forwarding', () => {
    it('gives the input the ref and the rest, and the outside the className', () => {
      const ref = createRef<HTMLInputElement>();
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      render(
        <Quantity
          ref={ref}
          id="seats"
          className="w-50"
          data-testid="seats"
          style={{ letterSpacing: 1 }}
          aria-keyshortcuts="Q"
          onFocus={onFocus}
          onBlur={onBlur}
          size="lg"
        />,
      );
      expect(ref.current).toBe(box());
      expect(box().id).toBe('seats');
      expect(box()).toHaveAttribute('data-testid', 'seats');
      expect(box()).toHaveAttribute('aria-keyshortcuts', 'Q');
      expect(box().style.letterSpacing).toBe('1px');
      const root = document.querySelector('[data-field]')!;
      expect(root).toHaveClass('w-50');
      expect(root).not.toHaveClass('w-40');
      fireEvent.focus(box());
      fireEvent.blur(box());
      expect(onFocus).toHaveBeenCalled();
      expect(onBlur).toHaveBeenCalled();
    });
  });

  describe('announcing', () => {
    const said = () => screen.getByRole('status').textContent;

    it('says a value a button gave while the input had no focus', async () => {
      render(<Quantity defaultValue={1} />);
      plus().focus();
      fireEvent.click(plus());
      await waitFor(() => expect(said()).toBe('2'));
    });

    it('leaves a focused input to say its own', async () => {
      const user = userEvent.setup();
      render(<Quantity defaultValue={1} />);
      await user.click(plus());
      await user.keyboard('{ArrowUp}');
      expect(box()).toHaveValue('3');
      expect(said()).toBe('');
    });
  });

  describe('motion', () => {
    let calls: { element: Element; frames: Keyframe[] }[];
    let reduced = false;
    let clock = 0;

    beforeEach(() => {
      calls = [];
      reduced = false;
      vi.spyOn(performance, 'now').mockImplementation(() => clock);
      vi.spyOn(window, 'matchMedia').mockImplementation(
        () => ({ matches: reduced }) as MediaQueryList,
      );
      HTMLElement.prototype.animate = function (this: Element, frames) {
        calls.push({ element: this, frames: frames as Keyframe[] });
        return { finished: new Promise(() => {}), cancel() {} } as unknown as Animation;
      };
    });
    afterEach(() => {
      vi.restoreAllMocks();
      delete (HTMLElement.prototype as { animate?: unknown }).animate;
    });

    const later = () => (clock += 1000);
    const press = async (button: HTMLElement) => {
      later();
      await act(async () => void fireEvent.click(button));
    };
    const rolls = () => calls.filter((call) => call.element === box());
    const ghost = () => document.querySelector('[data-number-input-ghost]')!;

    it('brings the value in from the side it went to, and the old one out', async () => {
      render(<Quantity defaultValue={5} />);
      await press(plus());
      expect(rolls()[0]!.frames[0]).toEqual({ opacity: 0, translate: '0 0.5em' });
      expect(ghost()).toHaveTextContent('5');
      expect(calls[1]!.element).toBe(ghost());
      expect(calls[1]!.frames[1]).toEqual({ opacity: 0, translate: '0 -0.5em' });
      await press(minus());
      expect(rolls()[1]!.frames[0]).toEqual({ opacity: 0, translate: '0 -0.5em' });
    });

    it('only cross-fades under reduced motion', async () => {
      reduced = true;
      render(<Quantity defaultValue={5} />);
      await press(plus());
      expect(calls.map((call) => call.frames)).toEqual([
        [{ opacity: 0 }, { opacity: 1 }],
        [{ opacity: 1 }, { opacity: 0 }],
      ]);
    });

    it('does not start again for changes in quick succession', async () => {
      render(<Quantity defaultValue={5} />);
      await press(plus());
      for (let i = 0; i < 4; i++) {
        clock += 60;
        await act(async () => void fireEvent.click(plus()));
      }
      expect(box()).toHaveValue('10');
      expect(rolls()).toHaveLength(1);
      await press(plus());
      expect(rolls()).toHaveLength(2);
    });

    it('leaves typing alone', async () => {
      const user = userEvent.setup();
      render(<Quantity />);
      await user.type(box(), '123');
      later();
      await act(async () => void (await user.tab()));
      expect(calls).toEqual([]);
    });

    it('cross-fades a value that is corrected on leaving or set from outside', async () => {
      const { rerender } = render(<Quantity value={5} />);
      later();
      await act(async () => rerender(<Quantity value={9} />));
      expect(rolls()).toHaveLength(1);
      expect(rolls()[0]!.frames[0]).toEqual({ opacity: 0, translate: '0 0.5em' });
    });

    it('does not move for a value the parent refuses', async () => {
      render(<Quantity value={5} />);
      await press(plus());
      expect(calls).toEqual([]);
    });
  });
});
