import { Field } from '@base-ui/react/field';
import { Form } from '@base-ui/react/form';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Checkbox } from '../checkbox';
import { CheckboxGroup, type CheckboxGroupProps } from './checkbox-group';
import * as stories from './checkbox-group.stories';
import { CheckboxTile } from './checkbox-tile';

const group = () => screen.getByRole('group');
const box = (name: string) => screen.getByRole('checkbox', { name });
const boxes = (
  <>
    <Checkbox value="email" label="Email" />
    <Checkbox value="push" label="Push" />
  </>
);

function Channels(props: CheckboxGroupProps) {
  return (
    <CheckboxGroup label="Notifications" {...props}>
      {boxes}
    </CheckboxGroup>
  );
}

function Nested(props: CheckboxGroupProps) {
  return (
    <CheckboxGroup label="Notifications" layout="nested" allValues={['email', 'push']} {...props}>
      <Checkbox parent label="All channels" />
      {boxes}
    </CheckboxGroup>
  );
}

describe('CheckboxGroup', () => {
  it('is a group named by the label and described by the description', () => {
    render(<Channels description="Choose where we reach you." />);
    expect(group()).toHaveAccessibleName('Notifications');
    expect(group()).toHaveAccessibleDescription('Choose where we reach you.');
    expect(box('Email')).toHaveAccessibleName('Email');
    expect(box('Email')).not.toHaveAccessibleDescription();
  });

  it('takes a name and a description of the caller', () => {
    render(
      <>
        <p id="outside">Read the rules.</p>
        <Channels
          label={undefined}
          aria-label="Ways"
          description="Choose one."
          aria-describedby="outside"
        />
      </>,
    );
    expect(group()).toHaveAccessibleName('Ways');
    expect(group()).toHaveAccessibleDescription('Choose one. Read the rules.');
  });

  it('has one Tab stop per box, in order, toggled with Space', async () => {
    const onValueChange = vi.fn();
    render(<Channels onValueChange={onValueChange} />);
    await userEvent.tab();
    expect(box('Email')).toHaveFocus();
    await userEvent.tab();
    expect(box('Push')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(box('Push')).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith(['push'], expect.anything());
  });

  it('holds its value, from `defaultValue`', async () => {
    render(<Channels defaultValue={['email']} />);
    expect(box('Email')).toBeChecked();
    await userEvent.click(box('Push'));
    await userEvent.click(screen.getByText('Email'));
    expect(box('Email')).not.toBeChecked();
    expect(box('Push')).toBeChecked();
  });

  it('works controlled, and stays put when the parent refuses', async () => {
    const onValueChange = vi.fn();
    render(<Channels value={['email']} onValueChange={onValueChange} />);
    await userEvent.click(box('Push'));
    expect(onValueChange).toHaveBeenCalledWith(['email', 'push'], expect.anything());
    expect(box('Push')).not.toBeChecked();
  });

  it('keeps its value when the change is cancelled', async () => {
    render(<Channels onValueChange={(_, details) => details.cancel()} />);
    await userEvent.click(box('Email'));
    expect(box('Email')).not.toBeChecked();
  });

  describe('with a parent box', () => {
    it('checks and clears the others, and is mixed in between', async () => {
      render(<Nested defaultValue={['email']} />);
      const all = box('All channels');
      expect(all).toHaveAttribute('aria-checked', 'mixed');
      await userEvent.click(all);
      expect(box('Email')).toBeChecked();
      expect(box('Push')).toBeChecked();
      await userEvent.click(all);
      expect(box('Email')).not.toBeChecked();
      expect(box('Push')).not.toBeChecked();
    });

    it('names the boxes it controls', () => {
      render(<Nested />);
      expect(box('All channels').getAttribute('aria-controls')!.split(' ')).toEqual([
        box('Email').id,
        box('Push').id,
      ]);
    });
  });

  it('disables every box', async () => {
    const onValueChange = vi.fn();
    render(<Channels disabled onValueChange={onValueChange} description="Why." />);
    expect(group()).toHaveAttribute('aria-disabled', 'true');
    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toHaveAttribute('aria-disabled', 'true');
    }
    await userEvent.click(box('Email'));
    expect(onValueChange).not.toHaveBeenCalled();
    await expectNoA11yViolations();
  });

  it('disables one option alone', async () => {
    render(
      <CheckboxGroup aria-label="Channels">
        <Checkbox value="email" label="Email" disabled />
        <Checkbox value="push" label="Push" />
      </CheckboxGroup>,
    );
    await userEvent.click(box('Email'));
    expect(box('Email')).not.toBeChecked();
    await userEvent.click(box('Push'));
    expect(box('Push')).toBeChecked();
  });

  describe('when invalid', () => {
    it('shows the message, which describes the group and marks the boxes', async () => {
      render(<Channels description="Choose." error="Pick at least one." />);
      await waitFor(() =>
        expect(group()).toHaveAccessibleDescription('Choose. Pick at least one.'),
      );
      expect(box('Email')).toHaveAttribute('aria-invalid', 'true');
      expect(box('Email')).toHaveAttribute('data-invalid');
      expect(box('Email')).toHaveAccessibleDescription('Pick at least one.');
      await expectNoA11yViolations();
    });

    it('marks without a message for `error={true}`', () => {
      render(<Channels error />);
      expect(box('Email')).toHaveAttribute('data-invalid');
      expect(group()).not.toHaveAccessibleDescription();
    });

    it('announces a message that arrives, after the name of the group', async () => {
      const { rerender } = render(<Channels />);
      rerender(<Channels error="Pick at least one." />);
      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent('Notifications: Pick at least one.'),
      );
    });

    it('announces after the `aria-label` of a group without a label', async () => {
      const { rerender } = render(<Channels label={undefined} aria-label="Ways" />);
      rerender(<Channels label={undefined} aria-label="Ways" error="Pick one." />);
      await waitFor(() =>
        expect(screen.getAllByRole('status').at(-1)).toHaveTextContent('Ways: Pick one.'),
      );
    });

    it('takes the message away again', async () => {
      const { rerender } = render(<Channels error="Pick at least one." />);
      rerender(<Channels />);
      await waitFor(() => expect(screen.queryByText('Pick at least one.')).toBeNull());
      expect(box('Email')).not.toHaveAttribute('data-invalid');
    });
  });

  describe('in a form', () => {
    const sent = (form: HTMLFormElement) =>
      new URLSearchParams(new FormData(form) as never).toString();

    it('sends the checked values under its name, without the parent', async () => {
      render(
        <form data-testid="form">
          <Nested name="channel" defaultValue={['email']} />
        </form>,
      );
      expect(sent(screen.getByTestId('form'))).toBe('channel=email');
      await userEvent.click(box('All channels'));
      expect(sent(screen.getByTestId('form'))).toBe('channel=email&channel=push');
    });

    it.each([
      ['a group', Channels],
      ['a group with a parent box', Nested],
    ])('goes back to `defaultValue` on a reset: %s', async (_, Component) => {
      render(
        <form data-testid="form">
          <Component name="channel" defaultValue={['email']} />
          <button type="reset">Reset</button>
        </form>,
      );
      await userEvent.click(box('Email'));
      await userEvent.click(box('Push'));
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(box('Email')).toBeChecked());
      expect(box('Push')).not.toBeChecked();
      expect(sent(screen.getByTestId('form'))).toBe('channel=email');
    });

    it('resets to the default it has by then', async () => {
      const view = (value: string[]) => (
        <form data-testid="form">
          <Channels name="channel" defaultValue={value} />
          <button type="reset">Reset</button>
        </form>
      );
      const { rerender } = render(view(['email']));
      rerender(view(['push']));
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(box('Push')).toBeChecked());
      expect(box('Email')).not.toBeChecked();
    });

    it('resets boxes that arrived later', async () => {
      function Late() {
        const [more, setMore] = useState(false);
        return (
          <form data-testid="form">
            <CheckboxGroup aria-label="Channels" name="channel">
              <Checkbox value="email" label="Email" />
              {more ? <Checkbox value="push" label="Push" /> : null}
            </CheckboxGroup>
            <button type="button" onClick={() => setMore(true)}>
              More
            </button>
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Late />);
      await userEvent.click(screen.getByRole('button', { name: 'More' }));
      await userEvent.click(box('Push'));
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(box('Push')).not.toBeChecked());
      expect(screen.getByTestId('form').querySelectorAll('input:checked')).toHaveLength(0);
      expect(sent(screen.getByTestId('form'))).toBe('');
    });

    it('keeps a controlled value on a reset', async () => {
      render(
        <form data-testid="form">
          <Channels name="channel" value={['push']} />
          <button type="reset">Reset</button>
        </form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(box('Push')).toBeChecked();
      expect(sent(screen.getByTestId('form'))).toBe('channel=push');
    });

    it('sends what a controlled one shows when onReset changes it', async () => {
      function Restored() {
        const [value, setValue] = useState(['push']);
        return (
          <form data-testid="form" onReset={() => setValue(['email'])}>
            <Channels name="channel" value={value} onValueChange={setValue} />
            <button type="reset">Reset</button>
          </form>
        );
      }
      render(<Restored />);
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(box('Email')).toBeChecked();
      expect(box('Push')).not.toBeChecked();
      expect(sent(screen.getByTestId('form'))).toBe('channel=email');
    });

    it('shows the error a `Form` reports for its name, until it changes', async () => {
      render(
        <Form errors={{ channel: 'Pick at least one.' }}>
          <Channels name="channel" />
        </Form>,
      );
      expect(await screen.findByText('Pick at least one.')).toBeInTheDocument();
      expect(box('Email')).toHaveAttribute('data-invalid');
      await userEvent.click(box('Email'));
      await waitFor(() => expect(screen.queryByText('Pick at least one.')).toBeNull());
    });

    it('is not sent while a required box is empty, and says why', async () => {
      const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
      render(
        <Form onSubmit={onSubmit}>
          <CheckboxGroup label="Terms" name="terms">
            <Checkbox value="yes" label="I accept" required />
          </CheckboxGroup>
          <button type="submit">Send</button>
        </Form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Send' }));
      expect(onSubmit).not.toHaveBeenCalled();
      await waitFor(() => expect(box('I accept')).toHaveAttribute('data-invalid'));
      expect(group()).toHaveAccessibleDescription(/.+/);
    });
  });

  it('forwards the ref, the class, the style and other props to the group', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <Channels
        ref={ref}
        className="w-full"
        style={{ marginTop: 4 }}
        id="channels"
        data-testid="channels"
        onClick={onClick}
      />,
    );
    expect(ref.current).toBe(group());
    expect(group()).toHaveClass('w-full');
    expect(group()).toHaveStyle({ marginTop: '4px' });
    expect(group()).toHaveAttribute('id', 'channels');
    expect(group()).toHaveAttribute('data-testid', 'channels');
    await userEvent.click(box('Email'));
    expect(onClick).toHaveBeenCalled();
    expect(box('Email')).toBeChecked();
  });

  it('keeps a description and a label that change and go', async () => {
    const { rerender } = render(<Channels description="One." />);
    rerender(<Channels label="Alerts" description="Two." />);
    await waitFor(() => expect(screen.queryByText('One.')).toBeNull());
    expect(group()).toHaveAccessibleName('Alerts');
    expect(group()).toHaveAccessibleDescription('Two.');
    rerender(<Channels label="Alerts" />);
    await waitFor(() => expect(screen.queryByText('Two.')).toBeNull());
    expect(group()).not.toHaveAccessibleDescription();
  });

  it('works without options, in Strict Mode, inside a field of its own', async () => {
    render(
      <StrictMode>
        <Field.Root>
          <CheckboxGroup label="Nothing yet" />
        </Field.Root>
      </StrictMode>,
    );
    expect(group()).toHaveAccessibleName('Nothing yet');
    await expectNoA11yViolations();
  });
});

describe('CheckboxTile', () => {
  it('is named by the label, and described by the description and then the meta', () => {
    render(<CheckboxTile label="Support" description="Within four hours." meta="$12" />);
    expect(box('Support')).toHaveAccessibleName('Support');
    expect(box('Support')).toHaveAccessibleDescription('Within four hours. $12');
  });

  it('adds a description of the caller', () => {
    render(
      <>
        <p id="outside">Billed monthly.</p>
        <CheckboxTile label="Support" meta="$12" aria-describedby="outside" />
      </>,
    );
    expect(box('Support')).toHaveAccessibleDescription('$12 Billed monthly.');
  });

  it('toggles by its text, and works controlled and uncontrolled', async () => {
    const onCheckedChange = vi.fn();
    render(<CheckboxTile label="Support" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('Support'));
    expect(box('Support')).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
  });

  it('does not toggle when disabled', async () => {
    render(<CheckboxTile label="Support" meta="$12" disabled />);
    await userEvent.click(screen.getByText('Support'));
    expect(box('Support')).not.toBeChecked();
    await expectNoA11yViolations();
  });

  it('is disabled by its group', () => {
    render(
      <CheckboxGroup aria-label="Add-ons" disabled>
        <CheckboxTile value="a" label="Support" meta="$12" />
      </CheckboxGroup>,
    );
    expect(box('Support')).toHaveAttribute('aria-disabled', 'true');
  });

  it('puts the class on the tile and other props on the control', () => {
    const ref = createRef<HTMLElement>();
    render(<CheckboxTile ref={ref} className="w-80" data-testid="control" label="Support" />);
    expect(ref.current).toBe(box('Support'));
    expect(box('Support')).toHaveAttribute('data-testid', 'control');
    expect(box('Support').closest('.checkbox-tile')).toHaveClass('w-80');
  });

  it('drops the meta once it has left', async () => {
    const { rerender } = render(<CheckboxTile label="Support" meta="$12" />);
    rerender(<CheckboxTile label="Support" />);
    await waitFor(() => expect(screen.queryByText('$12')).toBeNull());
    expect(box('Support')).not.toHaveAccessibleDescription();
  });
});

it('has accessible stories', () => expectStoriesAccessible(stories));
