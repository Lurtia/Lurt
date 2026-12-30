import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { SwatchPicker, type SwatchPickerProps } from './swatch-picker';
import * as stories from './swatch-picker.stories';
import { swatches } from './swatches';

// What of docs/quality.md does not apply: it opens nothing and removes nothing,
// and it has no loading state. The APG pattern is the radio group's.

const group = () => screen.getByRole('radiogroup');
const radio = (name: string) => screen.getByRole('radio', { name });
const Colour = (props: SwatchPickerProps) => <SwatchPicker label="Colour" {...props} />;

describe('SwatchPicker', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('semantics and keys', () => {
    it('is a radio group named by its label, a radio to a colour', async () => {
      const { container } = render(<Colour />);
      expect(group()).toHaveAccessibleName('Colour');
      expect(screen.getAllByRole('radio').map((item) => item.getAttribute('aria-label'))).toEqual(
        swatches.map((swatch) => swatch.label),
      );
      expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
      await expectNoA11yViolations(container);
    });

    it('takes a name without a label', () => {
      render(<SwatchPicker aria-label="Accent" />);
      expect(group()).toHaveAccessibleName('Accent');
    });

    it('is described by the helper', () => {
      render(<Colour helper="Shown on the label." />);
      expect(group()).toHaveAccessibleDescription('Shown on the label.');
    });

    it('is one Tab stop, on the picked colour, and arrows move the choice', async () => {
      const user = userEvent.setup();
      render(<Colour defaultValue="pink" />);
      await user.tab();
      expect(radio('Pink')).toHaveFocus();
      await user.keyboard('{ArrowRight}');
      expect(radio('Red')).toHaveFocus();
      expect(radio('Red')).toBeChecked();
      await user.keyboard('{ArrowUp}');
      expect(radio('Pink')).toBeChecked();
      await user.keyboard('{End}');
      expect(radio('Slate')).toBeChecked();
      await user.keyboard('{Home}');
      expect(radio('Blue')).toBeChecked();
      await user.tab();
      expect(document.body).toHaveFocus();
    });

    it('skips a colour that is disabled', async () => {
      const user = userEvent.setup();
      render(
        <Colour
          defaultValue="blue"
          options={swatches.slice(0, 3).map((swatch) => ({
            ...swatch,
            disabled: swatch.value === 'violet',
          }))}
        />,
      );
      expect(radio('Violet')).toHaveAttribute('aria-disabled', 'true');
      await user.click(radio('Violet'));
      expect(radio('Blue')).toBeChecked();
      await user.tab();
      await user.keyboard('{End}');
      expect(radio('Pink')).toBeChecked();
    });
  });

  describe('the value', () => {
    it('tells of the pick of an uncontrolled one', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Colour onValueChange={onValueChange} />);
      await user.click(radio('Teal'));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('teal', expect.anything());
      expect(radio('Teal')).toBeChecked();
    });

    it('follows a controlled one, and stays what it says', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Colour value="blue" onValueChange={() => {}} />);
      await user.click(radio('Teal'));
      expect(radio('Blue')).toBeChecked();
      rerender(<Colour value="sky" onValueChange={() => {}} />);
      expect(radio('Sky')).toBeChecked();
      rerender(<Colour value={null} onValueChange={() => {}} />);
      expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    });

    it('picks nothing while read-only or disabled', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const { rerender } = render(<Colour readOnly onValueChange={onValueChange} />);
      await user.click(radio('Teal'));
      rerender(<Colour disabled onValueChange={onValueChange} />);
      expect(radio('Teal')).toHaveAttribute('aria-disabled', 'true');
      await user.click(radio('Teal'));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('is disabled by a fieldset around it, as long as that lasts', async () => {
      const form = (disabled: boolean) => (
        <fieldset disabled={disabled}>
          <Colour />
        </fieldset>
      );
      const { rerender } = render(form(true));
      await waitFor(() => expect(radio('Blue')).toHaveAttribute('aria-disabled', 'true'));
      rerender(form(false));
      await waitFor(() => expect(radio('Blue')).not.toHaveAttribute('aria-disabled'));
    });
  });

  describe('forms', () => {
    const data = () => [...new FormData(document.querySelector('form')!)];

    it('submits under its name and goes back on reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <Colour name="colour" defaultValue="blue" />
          <button type="reset">Reset</button>
        </form>,
      );
      expect(data()).toEqual([['colour', 'blue']]);
      await user.click(radio('Teal'));
      expect(data()).toEqual([['colour', 'teal']]);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(radio('Blue')).toBeChecked());
      expect(data()).toEqual([['colour', 'blue']]);
    });

    it('stops a native form while a required colour is not picked', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Colour name="colour" required />
        </form>,
      );
      act(() => document.querySelector('form')!.requestSubmit());
      expect(onSubmit).not.toHaveBeenCalled();
      await user.click(radio('Teal'));
      act(() => document.querySelector('form')!.requestSubmit());
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('joins a Field of a Lurt Form: its name, message, invalid and value', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      const { container } = render(
        <Form onFormSubmit={onFormSubmit}>
          <Field name="colour" label="Label colour" description="For the board.">
            <SwatchPicker required label="Not this" helper="Nor this" />
          </Field>
          <button type="submit">Save</button>
        </Form>,
      );
      expect(group()).toHaveAccessibleName('Label colour');
      expect(screen.queryByText('Not this')).not.toBeInTheDocument();
      expect(screen.queryByText('Nor this')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      for (const item of screen.getAllByRole('radio')) {
        expect(item).toHaveAttribute('data-invalid');
      }
      expect(group()).toHaveAccessibleDescription(/For the board\. .+/);
      await expectNoA11yViolations(container);
      await user.click(radio('Teal'));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ colour: 'teal' }, expect.anything());
    });

    it('hands a Lurt Form its value under its own name', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Colour name="colour" defaultValue="sky" />
          <button type="submit">Save</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ colour: 'sky' }, expect.anything());
    });

    it('shows what a Form says of its name', async () => {
      render(
        <Form errors={{ colour: 'That one is taken.' }}>
          <Colour name="colour" />
        </Form>,
      );
      expect(await screen.findByText('That one is taken.')).toBeVisible();
      expect(group()).toHaveAttribute('aria-invalid', 'true');
    });

    it('shows an error under the swatches, and marks them', async () => {
      const { container } = render(<Colour error="Pick a colour." />);
      expect(screen.getByText('Pick a colour.')).toBeVisible();
      expect(group()).toHaveAttribute('aria-invalid', 'true');
      expect(group()).toHaveAccessibleDescription('Pick a colour.');
      expect(radio('Blue')).toHaveAttribute('data-invalid');
      await expectNoA11yViolations(container);
    });
  });

  it('takes colours of your own, and those of the theme by name', () => {
    render(
      <Colour
        options={[
          { value: 'pine', label: 'Pine', color: 'rgb(15, 118, 110)' },
          { value: 'violet', label: 'Violet' },
        ]}
      />,
    );
    expect(radio('Pine').querySelector('span')).toHaveStyle({
      backgroundColor: 'rgb(15, 118, 110)',
    });
    expect(radio('Violet').querySelector('span')).toHaveClass('bg-swatch-violet');
  });

  it('forwards the ref, the class and other props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Colour ref={ref} className="w-40" data-testid="colours" />);
    expect(screen.getByTestId('colours')).toBe(ref.current);
    expect(ref.current).toBe(group());
    expect(container.querySelector('.w-40')).toContainElement(ref.current);
  });

  it('works in Strict Mode', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('blue');
      return <Colour value={value} onValueChange={setValue} />;
    }
    render(
      <StrictMode>
        <Controlled />
      </StrictMode>,
    );
    await user.click(radio('Teal'));
    expect(radio('Teal')).toBeChecked();
  });
});
