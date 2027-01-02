import { Field } from '@base-ui/react/field';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Checkbox } from './checkbox';
import { Field as LurtField, Form } from '../field';
import * as stories from './checkbox.stories';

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
      return (
        <Checkbox label={checked ? 'On' : 'Off'} checked={checked} onCheckedChange={setChecked} />
      );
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
    ['sm', 'size-4', 'rounded-[min(var(--lurt-radius-mark,0.375rem),0.3125rem)]'],
    ['md', 'size-5', 'rounded-xs'],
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

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible while invalid and described by an error', async () => {
    render(
      <>
        <Checkbox label="Terms" aria-invalid aria-describedby="error" />
        <p id="error">Accept the terms.</p>
      </>,
    );
    await expectNoA11yViolations();
  });

  it('keeps its description when the caller adds one', () => {
    render(
      <>
        <Checkbox label="Terms" description="Version 2." aria-describedby="error" />
        <p id="error">Accept the terms.</p>
      </>,
    );
    expect(box()).toHaveAccessibleName('Terms');
    expect(box()).toHaveAccessibleDescription('Version 2. Accept the terms.');
  });

  it('keeps its name and description when the caller passes undefined', () => {
    render(
      <Checkbox
        label="Terms"
        description="Version 2."
        aria-labelledby={undefined}
        aria-describedby={undefined}
      />,
    );
    expect(box()).toHaveAccessibleName('Terms');
    expect(box()).toHaveAccessibleDescription('Version 2.');
  });

  it('takes its name and description from a Base UI field', () => {
    render(
      <Field.Root>
        <Field.Label>Terms</Field.Label>
        <Checkbox />
        <Field.Description>Version 2.</Field.Description>
      </Field.Root>,
    );
    expect(box()).toHaveAccessibleName('Terms');
    expect(box()).toHaveAccessibleDescription('Version 2.');
  });

  it('takes a name of its own beside a description', () => {
    render(<Checkbox aria-label="Accept" description="Version 2." />);
    expect(box()).toHaveAccessibleName('Accept');
    expect(box()).toHaveAccessibleDescription('Version 2.');
  });

  it('can be named by a label of the caller, through its id', async () => {
    render(
      <>
        <label htmlFor="terms">Accept the terms</label>
        <Checkbox id="terms" />
      </>,
    );
    expect(box()).toHaveAccessibleName('Accept the terms');
    await userEvent.click(screen.getByText('Accept the terms'));
    expect(box()).toBeChecked();
  });

  it('fades an old description out before it is gone', async () => {
    const { rerender } = render(<Checkbox label="Push" description="Some." />);
    rerender(<Checkbox label="Push" description="All." />);
    expect(screen.getByText('All.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Some.')).toBeNull());
    expect(box()).toHaveAccessibleDescription('All.');

    rerender(<Checkbox label="Push" />);
    expect(box()).not.toHaveAccessibleDescription();
    await waitFor(() => expect(screen.queryByText('All.')).toBeNull());
  });

  it('is named by a label of yours, not by a description alone', async () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <label htmlFor="terms">Accept the terms</label>
        <Checkbox id="terms" description="Version 2." onCheckedChange={onCheckedChange} />
      </>,
    );
    expect(box()).toHaveAccessibleName('Accept the terms');
    expect(box()).toHaveAccessibleDescription('Version 2.');
    // The description still toggles it, once.
    await userEvent.click(screen.getByText('Version 2.'));
    expect(box()).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledOnce();
  });

  it('toggles once on a description inside a label of yours', async () => {
    render(
      <label>
        Accept the terms
        <Checkbox description="Version 2." />
      </label>,
    );
    await userEvent.click(screen.getByText('Version 2.'));
    expect(box()).toBeChecked();
  });

  it('leaves a link in a description alone, and a disabled box', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Checkbox
        aria-label="Terms"
        description={<a href="#terms">Read them</a>}
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByRole('link'));
    rerender(
      <Checkbox
        aria-label="Terms"
        description="Version 2."
        disabled
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByText('Version 2.'));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('keeps the same control, and its focus, as text comes and goes', async () => {
    const { rerender } = render(<Checkbox aria-label="Push" />);
    const control = box();
    control.focus();
    for (const text of [{ description: 'Some.' }, { label: 'Push' }, {}]) {
      rerender(<Checkbox aria-label="Push" {...text} />);
      expect(box()).toBe(control);
      expect(control).toHaveFocus();
    }
  });

  it('toggles once on the text a row gained, or on the box beside it', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(<Checkbox aria-label="Push" onCheckedChange={onCheckedChange} />);
    rerender(<Checkbox label="Push" onCheckedChange={onCheckedChange} />);
    await userEvent.click(await screen.findByText('Push'));
    expect(box()).toBeChecked();
    await userEvent.click(box());
    expect(box()).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(box()).toHaveAccessibleName('Push');
  });

  it('takes empty text for none', () => {
    render(<Checkbox aria-label="Email" label="" description="" />);
    expect(box()).toHaveAccessibleName('Email');
    expect(box()).not.toHaveAccessibleDescription();
    expect(box().closest('label')).toBeNull();
  });

  it('keeps a controlled value the parent refuses to change', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Email" checked={false} onCheckedChange={onCheckedChange} />);
    await userEvent.click(box());
    await userEvent.click(screen.getByText('Email'));
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(box()).not.toBeChecked();
  });

  it('keeps its value when the change is cancelled', async () => {
    render(<Checkbox label="Email" onCheckedChange={(_, details) => details.cancel()} />);
    await userEvent.click(box());
    expect(box()).not.toBeChecked();
  });

  it('cannot be toggled when read only', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Email" readOnly onCheckedChange={onCheckedChange} />);
    await userEvent.click(box());
    await userEvent.click(screen.getByText('Email'));
    await userEvent.keyboard(' ');
    expect(box()).not.toBeChecked();
    expect(box()).toHaveAttribute('aria-readonly', 'true');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('is one Tab stop', async () => {
    render(
      <>
        <Checkbox label="Email" />
        <Checkbox label="Push" />
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole('checkbox', { name: 'Email' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('checkbox', { name: 'Push' })).toHaveFocus();
  });

  it('follows rapid toggling, in Strict Mode too', async () => {
    render(<Checkbox label="Email" />, { reactStrictMode: true });
    for (let index = 0; index < 7; index++) await userEvent.click(box());
    expect(box()).toBeChecked();
  });

  it('passes what it does not know to the control, beside its own handlers', async () => {
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox
        aria-label="Email"
        data-testid="control"
        style={{ order: 1 }}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onCheckedChange={onCheckedChange}
      />,
    );
    expect(screen.getByTestId('control')).toBe(box());
    expect(box()).toHaveStyle({ order: 1 });
    await userEvent.click(box());
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('hands out the hidden input', () => {
    const inputRef = createRef<HTMLInputElement>();
    render(<Checkbox aria-label="Email" name="email" inputRef={inputRef} />);
    expect(inputRef.current).toHaveAttribute('name', 'email');
  });

  it('widens its target beyond the box', () => {
    render(<Checkbox aria-label="Email" />);
    expect(box()).toHaveClass('after:absolute', 'after:-inset-1.5');
  });

  describe('in a form', () => {
    const data = () => new FormData(screen.getByTestId<HTMLFormElement>('form'));
    // The box follows a reset on the next task.
    const reset = () =>
      act(async () => {
        screen.getByTestId<HTMLFormElement>('form').reset();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

    it('submits its name and value', () => {
      render(
        <form data-testid="form">
          <Checkbox label="Terms" name="terms" defaultChecked />
          <Checkbox label="Tracking" name="tracking" uncheckedValue="off" />
        </form>,
      );
      expect(data().get('terms')).toBe('on');
      expect(data().get('tracking')).toBe('off');
    });

    it('goes back to its default on reset, and sends what it shows', async () => {
      const onCheckedChange = vi.fn();
      render(
        <form data-testid="form">
          <Checkbox label="Terms" name="terms" onCheckedChange={onCheckedChange} />
          <Checkbox label="News" name="news" defaultChecked />
        </form>,
      );
      const [terms, news] = screen.getAllByRole('checkbox');
      await userEvent.click(terms!);
      await userEvent.click(news!);

      await reset();
      expect(terms).not.toBeChecked();
      expect(news).toBeChecked();
      expect([...data().keys()]).toEqual(['news']);
      expect(onCheckedChange).toHaveBeenCalledOnce();

      await userEvent.click(terms!);
      expect(data().get('terms')).toBe('on');
    });

    it('keeps a controlled value through a reset', async () => {
      render(
        <form data-testid="form">
          <Controlled />
        </form>,
      );
      await userEvent.click(box());
      await reset();
      expect(box()).toBeChecked();
      expect(data().get('news')).toBe('on');
    });

    it('sends what a controlled one shows when onReset changes it', async () => {
      function Restored() {
        const [checked, setChecked] = useState(true);
        return (
          <form data-testid="form" onReset={() => setChecked(true)}>
            <Checkbox label="News" name="news" checked={checked} onCheckedChange={setChecked} />
          </form>
        );
      }
      render(<Restored />);
      await userEvent.click(box());
      await reset();
      expect(box()).toBeChecked();
      expect(data().get('news')).toBe('on');
    });

    it.each([
      ['on the value', true],
      ['off the value', false],
    ])('keeps a mixed box %s it was given when onReset brings it back', async (_, restored) => {
      function Restored() {
        const [state, setState] = useState({ checked: restored, indeterminate: true });
        return (
          <form
            data-testid="form"
            onReset={() => setState({ checked: restored, indeterminate: true })}
          >
            <Checkbox
              label="All"
              name="all"
              {...state}
              onCheckedChange={(checked) => setState({ checked, indeterminate: false })}
            />
            <button
              type="button"
              onClick={() => setState({ checked: !restored, indeterminate: false })}
            >
              Other
            </button>
          </form>
        );
      }
      render(<Restored />);
      await userEvent.click(screen.getByRole('button', { name: 'Other' }));
      await reset();
      expect(box()).toBePartiallyChecked();
      expect(data().get('all')).toBe(restored ? 'on' : null);
    });

    it('stays when the reset is cancelled', async () => {
      render(
        <form data-testid="form" onReset={(event) => event.preventDefault()}>
          <Checkbox label="Terms" name="terms" />
        </form>,
      );
      await userEvent.click(box());
      await reset();
      expect(box()).toBeChecked();
    });

    it('follows the reset of a form it only names', async () => {
      render(
        <>
          <form data-testid="form" id="signup" />
          <Checkbox label="Terms" name="terms" form="signup" />
        </>,
      );
      await userEvent.click(box());
      await reset();
      expect(box()).not.toBeChecked();
    });

    it('is disabled by a disabled fieldset around it, as long as that lasts', async () => {
      const onCheckedChange = vi.fn();
      const form = (disabled: boolean) => (
        <fieldset disabled={disabled}>
          <legend>
            <Checkbox label="All" />
          </legend>
          <fieldset>
            <Checkbox label="Terms" onCheckedChange={onCheckedChange} />
          </fieldset>
        </fieldset>
      );
      const { rerender } = render(form(true));
      const [all, terms] = screen.getAllByRole('checkbox');
      expect(terms).toHaveAttribute('aria-disabled', 'true');
      // What is in the legend stays usable.
      expect(all).not.toHaveAttribute('aria-disabled');

      await userEvent.click(terms!);
      await userEvent.click(screen.getByText('Terms'));
      expect(terms).not.toBeChecked();
      expect(onCheckedChange).not.toHaveBeenCalled();

      rerender(form(false));
      await waitFor(() => expect(terms).not.toHaveAttribute('aria-disabled'));
      await userEvent.click(terms!);
      expect(terms).toBeChecked();
    });

    it('blocks a required box that is not checked', async () => {
      render(
        <form data-testid="form">
          <Checkbox label="Terms" name="terms" required />
        </form>,
      );
      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(box()).toHaveAttribute('aria-required', 'true');
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(box());
      expect(form.checkValidity()).toBe(true);
    });
  });
});

function Controlled() {
  const [checked, setChecked] = useState(false);
  return <Checkbox label="News" name="news" checked={checked} onCheckedChange={setChecked} />;
}

describe('invalid', () => {
  it('is invalid as the Field around it is, and not otherwise', () => {
    const { rerender } = render(
      <LurtField status="invalid" message="Accept the terms.">
        <Checkbox label="I accept" />
      </LurtField>,
    );
    const box = screen.getByRole('checkbox');
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(box).toHaveAttribute('data-invalid');
    expect(box).toHaveClass('choice-invalid');
    expect(box).toHaveAccessibleDescription('Accept the terms.');
    rerender(
      <LurtField>
        <Checkbox label="I accept" />
      </LurtField>,
    );
    expect(box).not.toHaveAttribute('aria-invalid');
    expect(box).not.toHaveAttribute('data-invalid');
  });

  it('is invalid after a Form is sent without a required box', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <LurtField name="terms">
          <Checkbox label="I accept" required />
        </LurtField>
        <button type="submit">Send</button>
      </Form>,
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const box = screen.getByRole('checkbox');
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(onFormSubmit).not.toHaveBeenCalled();
    await user.click(box);
    await waitFor(() => expect(box).not.toHaveAttribute('aria-invalid'));
  });

  it('takes aria-invalid of its own', () => {
    render(<Checkbox label="I accept" aria-invalid />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  });
});
