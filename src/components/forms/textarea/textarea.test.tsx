import { Form } from '@base-ui/react/form';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Textarea } from './textarea';
import * as stories from './textarea.stories';

describe('Textarea', () => {
  it('is a textarea named by its label and described by the helper text', () => {
    render(<Textarea label="Description" helper="Optional." />);
    const textarea = screen.getByRole('textbox', { name: 'Description' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAccessibleDescription('Optional.');
    expect(textarea).toHaveClass('rounded-control-lg', 'min-h-24', 'field-border', 'field-text-motion');
  });

  it('passes textarea props and the ref through', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea aria-label="Note" ref={ref} rows={6} name="note" maxLength={10} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('rows', '6');
    expect(textarea).toHaveAttribute('name', 'note');
    expect(textarea).toHaveAttribute('maxlength', '10');
    expect(ref.current).toBe(textarea);
  });

  it('takes several lines, uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<Textarea aria-label="Note" defaultValue="one" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), '{Enter}two');
    expect(screen.getByRole('textbox')).toHaveValue('one\ntwo');
    expect(onValueChange).toHaveBeenLastCalledWith('one\ntwo', expect.anything());
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('');
      return <Textarea aria-label="Note" value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole('textbox'), 'hi');
    expect(screen.getByRole('textbox')).toHaveValue('hi');
  });

  it('marks an error', () => {
    render(<Textarea label="Note" error="Too short." />);
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('data-invalid');
    expect(textarea).toHaveAccessibleDescription('Too short.');
  });

  it('cannot be typed in when disabled', async () => {
    render(<Textarea aria-label="Note" disabled />);
    await userEvent.type(screen.getByRole('textbox'), 'x');
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible when invalid and when disabled', async () => {
    render(
      <>
        <Textarea label="Invalid" error="Too short." />
        <Textarea label="Disabled" helper="Not now." disabled />
        <Textarea aria-label="Unlabelled" />
      </>,
    );
    await expectNoA11yViolations();
  });

  it('adds the description of the caller to its own', () => {
    render(
      <>
        <span id="extra">Markdown works.</span>
        <Textarea label="Note" helper="Optional." aria-describedby="extra" />
      </>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Markdown works. Optional.');
  });

  it('keeps its own description and invalid state when the caller passes none', () => {
    render(
      <Textarea label="Note" error="Too short." aria-describedby={undefined} aria-invalid={undefined} />,
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAccessibleDescription('Too short.');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps what the caller says about validity while the field has nothing to add', () => {
    render(<Textarea aria-label="Note" aria-invalid="spelling" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'spelling');
  });

  it('can be named by another element', () => {
    render(
      <>
        <h2 id="title">Feedback</h2>
        <Textarea aria-labelledby="title" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Feedback' })).toBeInTheDocument();
  });

  it('has a wrapper that shrinks to a width of its own, but not to a percentage', () => {
    const wrapper = (width: number | string | undefined) => {
      const { unmount } = render(<Textarea aria-label="Note" style={{ width }} />);
      const shrinks = screen.getByRole('textbox').parentElement!.classList.contains('w-fit');
      unmount();
      return shrinks;
    };
    expect([200, '12rem', '100%', 'calc(100% - 8px)', undefined].map(wrapper)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('forwards attributes to the textarea and className to the outermost element', () => {
    const { container } = render(
      <Textarea
        label="Note"
        id="note"
        className="max-w-80"
        style={{ width: 200 }}
        data-testid="area"
        dir="rtl"
        placeholder="Write"
        readOnly
      />,
    );
    const textarea = screen.getByTestId('area');
    expect(textarea).toBe(screen.getByRole('textbox', { name: 'Note' }));
    expect(textarea).toHaveAttribute('id', 'note');
    expect(textarea).toHaveAttribute('dir', 'rtl');
    expect(textarea).toHaveAttribute('placeholder', 'Write');
    expect(textarea).toHaveAttribute('readonly');
    expect(textarea).toHaveStyle({ width: '200px' });
    expect(textarea).not.toHaveClass('max-w-80');
    expect(container.firstElementChild).toHaveClass('max-w-80');
    expect(screen.getByText('Note')).toHaveAttribute('for', 'note');
  });

  it('calls the handlers of the caller as well as its own', async () => {
    const handlers = {
      onChange: vi.fn(),
      onValueChange: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onKeyDown: vi.fn(),
    };
    render(<Textarea label="Note" {...handlers} />);
    await userEvent.type(screen.getByRole('textbox'), 'a');
    await userEvent.tab();
    expect(handlers.onChange).toHaveBeenCalledOnce();
    expect(handlers.onValueChange).toHaveBeenCalledOnce();
    expect(handlers.onFocus).toHaveBeenCalledOnce();
    expect(handlers.onBlur).toHaveBeenCalledOnce();
    expect(handlers.onKeyDown).toHaveBeenCalled();
    // The field saw the same events.
    expect(screen.getByRole('textbox')).toHaveAttribute('data-touched');
    expect(screen.getByRole('textbox')).toHaveAttribute('data-filled');
  });

  it('stays put when the parent refuses a controlled value', async () => {
    const onValueChange = vi.fn();
    render(<Textarea aria-label="Note" value="fixed" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), 'x');
    expect(onValueChange).toHaveBeenCalledWith('fixedx', expect.anything());
    expect(screen.getByRole('textbox')).toHaveValue('fixed');
  });

  it('submits under its name and resets with the form', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget).get('note'));
        }}
      >
        <Textarea label="Note" name="note" defaultValue="one" required />
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </form>,
    );
    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeRequired();
    await userEvent.type(textarea, ' two');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith('one two');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(textarea).toHaveValue('one');
  });

  it('shows what native validation reports in a Form', async () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <Textarea label="Note" name="note" required helper="Say what changed." />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button'));
    const textarea = screen.getByRole('textbox');
    await waitFor(() => expect(textarea).toHaveAttribute('aria-invalid', 'true'));
    expect(textarea).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.type(textarea, 'Done');
    await waitFor(() => expect(textarea).not.toHaveAttribute('aria-invalid'));
    expect(textarea).toHaveAccessibleDescription('Say what changed.');
  });

  it('leaves the text of a changed error behind', async () => {
    const { rerender } = render(<Textarea label="Note" error="Too short." />);
    rerender(<Textarea label="Note" error="Too long." />);
    await waitFor(() => expect(screen.queryByText('Too short.')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Too long.');
  });

  it('turns the helper red and keeps it for error={true}', () => {
    render(<Textarea label="Note" helper="Required." error />);
    expect(screen.getByText('Required.').closest('p > span')).toHaveClass('text-danger');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a rich error and the number zero', () => {
    render(
      <>
        <Textarea
          aria-label="Rich"
          error={
            <>
              See <a href="#rules">the rules</a>.
            </>
          }
        />
        <Textarea aria-label="Zero" helper={0} />
      </>,
    );
    expect(screen.getByRole('link', { name: 'the rules' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Zero' })).toHaveAccessibleDescription('0');
  });

  it('adds nothing for empty strings', () => {
    render(<Textarea aria-label="Note" label="" helper="" error="" />);
    const textarea = screen.getByRole('textbox', { name: 'Note' });
    expect(textarea).not.toHaveAttribute('aria-describedby');
    expect(textarea).not.toHaveAttribute('aria-invalid');
    expect(document.querySelector('label')).not.toBeInTheDocument();
  });

  it('holds hundreds of lines', () => {
    const value = Array.from({ length: 500 }, (_, line) => `Line ${line}`).join('\n');
    render(<Textarea aria-label="Note" defaultValue={value} />);
    expect(screen.getByRole('textbox')).toHaveValue(value);
  });

  it('can be taken away while its message is changing, in Strict Mode', async () => {
    const error = vi.spyOn(console, 'error');
    const view = (message?: string) => (
      <StrictMode>
        <Textarea label="Note" helper="Optional." error={message} />
      </StrictMode>
    );
    const { rerender, unmount } = render(view());
    for (const message of ['One.', 'Two.', undefined, 'Three.']) rerender(view(message));
    unmount();
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('hydrates the server markup as it is', async () => {
    const element = <Textarea label="Note" error="Too short." defaultValue="Hi" />;
    const container = document.createElement('div');
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const textarea = container.querySelector('textarea')!;
    expect(container.querySelector('label')).toHaveAttribute('for', textarea.id);

    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(container, element, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.querySelector('textarea')).toBe(textarea);
    expect(textarea).toHaveAccessibleName('Note');
    expect(textarea).toHaveAccessibleDescription('Too short.');
    await act(async () => root.unmount());
    container.remove();
  });
});
