import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Radio } from './radio';
import { RadioGroup, type RadioGroupProps } from './radio-group';
import * as stories from './radio-group.stories';

function Plans(props: RadioGroupProps) {
  return (
    <RadioGroup aria-label="Plan" {...props}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
    </RadioGroup>
  );
}

const radio = (name: string) => screen.getByRole('radio', { name });
/** The group follows a form reset once the form has reset its inputs. */
const reset = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
};
const data = () => new FormData(screen.getByRole('form'));

describe('RadioGroup', () => {
  it('holds one choice, uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<Plans defaultValue="free" onValueChange={onValueChange} />);
    expect(screen.getByRole('radiogroup', { name: 'Plan' })).toBeInTheDocument();
    await userEvent.click(screen.getByText('Pro'));
    expect(radio('Pro')).toBeChecked();
    expect(radio('Free')).not.toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('pro', expect.anything());
    // The old dot leaves.
    await waitFor(() => expect(radio('Free').childElementCount).toBe(0));
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('pro');
      return (
        <>
          <Plans value={value} onValueChange={setValue} />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.click(radio('Free'));
    expect(screen.getByRole('status')).toHaveTextContent('free');
  });

  it('moves the choice with the arrow keys', async () => {
    render(<Plans defaultValue="free" />);
    await userEvent.tab();
    expect(radio('Free')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('Pro')).toHaveFocus();
    expect(radio('Pro')).toBeChecked();
  });

  it('disables every radio', async () => {
    render(<Plans disabled />);
    await userEvent.click(screen.getByText('Pro'));
    expect(radio('Pro')).not.toBeChecked();
  });

  it('merges className', () => {
    render(<Plans className="flex-row" />);
    expect(screen.getByRole('radiogroup')).toHaveClass('flex-row', 'gap-4');
    expect(screen.getByRole('radiogroup')).not.toHaveClass('flex-col');
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('stays put when a controlled value is not changed', async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Order">
        <Plans value="free" name="plan" onValueChange={onValueChange} />
      </form>,
    );
    await userEvent.click(radio('Pro'));
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(radio('Free')).toBeChecked();
    expect(data().get('plan')).toBe('free');
  });

  it('stays put when the change is cancelled', async () => {
    render(<Plans defaultValue="free" onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(radio('Pro'));
    expect(radio('Free')).toBeChecked();
  });

  it('picks nothing for null', () => {
    render(<Plans value={null as unknown as string} />);
    expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
  });

  it('reports a change once, however often the radio is clicked', async () => {
    const onValueChange = vi.fn();
    render(<Plans onValueChange={onValueChange} />);
    await userEvent.dblClick(radio('Pro'));
    await userEvent.click(screen.getByText('Pro'));
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it('submits its name and resets to the default', async () => {
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <form aria-label="Order">
          <Plans name="plan" defaultValue="free" onValueChange={onValueChange} />
          <button type="reset">Reset</button>
        </form>
      </StrictMode>,
    );
    expect(data().get('plan')).toBe('free');
    await userEvent.click(radio('Pro'));
    expect(data().get('plan')).toBe('pro');
    await reset();
    expect(radio('Free')).toBeChecked();
    expect(radio('Pro')).not.toBeChecked();
    expect(data().get('plan')).toBe('free');
    // A reset is not a choice.
    expect(onValueChange).toHaveBeenCalledOnce();
    // And the next one is.
    await userEvent.click(radio('Pro'));
    expect(data().get('plan')).toBe('pro');
  });

  it('resets to the default it has by then, as after a save', async () => {
    const Order = ({ saved }: { saved: string }) => (
      <form aria-label="Order">
        <Plans name="plan" defaultValue={saved} />
        <button type="reset">Reset</button>
      </form>
    );
    const { rerender } = render(<Order saved="free" />);
    await userEvent.click(radio('Pro'));
    rerender(<Order saved="pro" />);
    await reset();
    expect(radio('Pro')).toBeChecked();
    expect(data().get('plan')).toBe('pro');
  });

  it('resets to nothing without a default, and is required again', async () => {
    render(
      <form aria-label="Order">
        <Plans name="plan" required />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(radio('Pro'));
    expect(form.checkValidity()).toBe(true);
    await reset();
    expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    expect(data().get('plan')).toBeNull();
    expect(form.checkValidity()).toBe(false);
  });

  it('keeps a controlled value through a reset', async () => {
    render(
      <form aria-label="Order">
        <Plans name="plan" value="pro" />
        <button type="reset">Reset</button>
      </form>,
    );
    await reset();
    expect(radio('Pro')).toBeChecked();
    expect(data().get('plan')).toBe('pro');
  });

  it('leaves a cancelled reset alone', async () => {
    render(
      <form aria-label="Order" onReset={(event) => event.preventDefault()}>
        <Plans name="plan" defaultValue="free" />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(radio('Pro'));
    await reset();
    expect(radio('Pro')).toBeChecked();
    expect(data().get('plan')).toBe('pro');
  });

  it('follows the reset of a form it only points at', async () => {
    render(
      <>
        <form aria-label="Order" id="order">
          <button type="reset">Reset</button>
        </form>
        <Plans name="plan" form="order" defaultValue="free" />
      </>,
    );
    await userEvent.click(radio('Pro'));
    await reset();
    expect(radio('Free')).toBeChecked();
    expect(data().get('plan')).toBe('free');
  });

  it('goes to the ends with Home and End, past what is disabled', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" defaultValue="two" onValueChange={onValueChange}>
        <Radio value="one" label="One" disabled />
        <Radio value="two" label="Two" />
        <Radio value="three" label="Three" />
        <Radio value="four" label="Four" disabled />
      </RadioGroup>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    expect(radio('Three')).toHaveFocus();
    expect(radio('Three')).toBeChecked();
    await userEvent.keyboard('{Home}');
    expect(radio('Two')).toHaveFocus();
    expect(radio('Two')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['three', 'two']);
  });

  it('passes over a radio that cannot take focus, as a hidden one cannot', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" defaultValue="two" onValueChange={onValueChange}>
        <Radio value="one" label="One" />
        <Radio value="two" label="Two" />
        <Radio value="three" label="Three" />
        <Radio value="four" label="Four" />
      </RadioGroup>,
    );
    // jsdom has no layout, so a hidden radio still takes focus there.
    for (const name of ['One', 'Four']) {
      vi.spyOn(radio(name), 'focus').mockImplementation(() => {});
    }
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    expect(radio('Three')).toBeChecked();
    await userEvent.keyboard('{Home}');
    expect(radio('Two')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['three', 'two']);
  });

  it('picks once when Home follows an arrow', async () => {
    const onValueChange = vi.fn();
    render(<Plans defaultValue="free" onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Home}');
    expect(radio('Free')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['pro', 'free']);
  });

  it('keeps the tab stop with the choice made by Home or End', async () => {
    render(<Plans defaultValue="free" />);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    expect(radio('Pro')).toHaveAttribute('tabindex', '0');
    expect(radio('Free')).toHaveAttribute('tabindex', '-1');
  });

  it('only moves with Home and End when read-only', async () => {
    render(<Plans defaultValue="free" readOnly />);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    expect(radio('Pro')).toHaveFocus();
    expect(radio('Free')).toBeChecked();
  });

  it('leaves Home and End to others', async () => {
    const onKeyDown = vi.fn((event: React.KeyboardEvent) => {
      if (event.key === 'End') event.preventDefault();
    });
    render(
      <RadioGroup aria-label="Outer" defaultValue="free" onKeyDown={onKeyDown}>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
        <input aria-label="Other" defaultValue="text" />
        <RadioGroup aria-label="Inner">
          <Radio value="a" label="A" />
          <Radio value="b" label="B" />
        </RadioGroup>
      </RadioGroup>,
    );
    // With a modifier they are the browser's.
    act(() => radio('Free').focus());
    fireEvent.keyDown(radio('Free'), { key: 'Home', ctrlKey: true });
    fireEvent.keyDown(radio('Free'), { key: 'End', altKey: true });
    expect(radio('Free')).toHaveFocus();
    // The caller's handler ran first and said no.
    await userEvent.keyboard('{End}');
    expect(radio('Free')).toHaveFocus();
    expect(onKeyDown).toHaveBeenCalled();
    // A text field keeps its caret keys.
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('textbox')).toHaveFocus();
    // A nested group moves within itself.
    act(() => radio('A').focus());
    await userEvent.keyboard('{End}');
    expect(radio('B')).toBeChecked();
    expect(radio('Free')).toBeChecked();
  });

  it('keeps a tab stop when the chosen radio is removed or disabled', async () => {
    function Changing({ pro }: { pro: 'there' | 'disabled' | 'gone' }) {
      return (
        <RadioGroup aria-label="Plan" defaultValue="pro">
          <Radio value="free" label="Free" />
          {pro === 'gone' ? null : <Radio value="pro" label="Pro" disabled={pro === 'disabled'} />}
          <Radio value="team" label="Team" />
        </RadioGroup>
      );
    }
    const { rerender } = render(<Changing pro="there" />);
    await waitFor(() => expect(radio('Pro')).toHaveAttribute('tabindex', '0'));
    rerender(<Changing pro="disabled" />);
    await waitFor(() => expect(radio('Free')).toHaveAttribute('tabindex', '0'));
    rerender(<Changing pro="gone" />);
    await userEvent.tab();
    expect(radio('Free')).toHaveFocus();
  });

  it('forwards to the group', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <RadioGroup
        ref={ref}
        aria-label="Plan"
        aria-describedby="hint"
        id="plan"
        data-testid="group"
        style={{ order: 2 }}
      />,
    );
    const group = screen.getByRole('radiogroup');
    expect(ref.current).toBe(group);
    expect(screen.getByTestId('group')).toBe(group);
    expect(group).toHaveAttribute('id', 'plan');
    expect(group).toHaveAttribute('aria-describedby', 'hint');
    expect(group).toHaveStyle({ order: '2' });
  });

  it('takes one radio or hundreds', async () => {
    const values = Array.from({ length: 300 }, (_, index) => `${index + 1}`);
    const { rerender } = render(
      <RadioGroup aria-label="Number">
        <Radio key="1" value="1" label="1" />
      </RadioGroup>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('1')).toHaveFocus();
    rerender(
      <RadioGroup aria-label="Number">
        {values.map((value) => (
          <Radio key={value} value={value} label={value} />
        ))}
      </RadioGroup>,
    );
    await userEvent.keyboard('{End}');
    expect(radio('300')).toBeChecked();
  });
});
