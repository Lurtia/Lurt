import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import { EditableTitle, type EditableTitleProps } from './editable-title';
import * as stories from './editable-title.stories';

function setup(props: Partial<EditableTitleProps> = {}) {
  const onValueChange = vi.fn();
  const view = render(
    <>
      <EditableTitle defaultValue="Release notes" onValueChange={onValueChange} {...props} />
      <button type="button">Next</button>
    </>,
    { wrapper: StrictMode },
  );
  return { ...view, onValueChange, user: userEvent.setup() };
}

const field = () => screen.getByRole<HTMLTextAreaElement>('textbox');
const heading = () => screen.getByRole('heading');

async function rewrite(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.clear(field());
  if (text) await user.type(field(), text);
}

describe('EditableTitle', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a heading that holds a field named "Title"', async () => {
    const { container } = setup();
    expect(heading().tagName).toBe('H1');
    expect(heading()).toHaveAccessibleName('Release notes');
    expect(field()).toHaveAccessibleName('Title');
    expect(field()).toHaveValue('Release notes');
    await expectNoA11yViolations(container);
  });

  it('takes its level, element, name and class', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <EditableTitle
        ref={ref}
        level="h3"
        render={<h2 />}
        aria-label="Issue title"
        className="mine"
        name="title"
        maxLength={80}
      />,
    );
    expect(heading().tagName).toBe('H2');
    expect(heading()).toHaveClass('mine', 'text-heading-h3');
    expect(ref.current).toBe(field());
    expect(field()).toHaveAccessibleName('Issue title');
    expect(field()).toHaveAttribute('name', 'title');
    expect(field()).toHaveAttribute('maxlength', '80');
  });

  it('saves on Enter, trimmed, and leaves the focus on the heading', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, '  Changelog ');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Changelog');
    expect(field()).toHaveValue('Changelog');
    expect(heading()).toHaveFocus();
  });

  it('does so in a shadow root too', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { getByRole } = renderInShadow(
      <EditableTitle defaultValue="Release" onValueChange={onValueChange} />,
    );
    const title = getByRole('textbox');
    await user.type(title, ' notes');
    fireEvent.blur(title);
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => title.blur());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Release notes');
  });

  it('goes on with an edit while another window has the focus', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, 'Chang');
    fireEvent.blur(field());
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(field(), 'elog');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Changelog');
  });

  it('saves when the field is left', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, 'Changelog');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Changelog');
  });

  it('puts the old title back on Escape, and keeps the key to itself', async () => {
    const onKeyDown = vi.fn();
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <div onKeyDown={onKeyDown}>
        <EditableTitle defaultValue="Release notes" onValueChange={onValueChange} />
      </div>,
    );
    await rewrite(user, 'Changelog');
    onKeyDown.mockClear();
    await user.keyboard('{Escape}');
    expect(field()).toHaveValue('Release notes');
    expect(heading()).toHaveFocus();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('goes on with Tab from the heading, and back into the field with Enter', async () => {
    const { user } = setup();
    await user.tab();
    expect(field()).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(field()).toHaveAttribute('tabindex', '-1');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    // Once the heading is left, the field is in the Tab order again.
    expect(field()).not.toHaveAttribute('tabindex');

    await user.tab({ shift: true });
    expect(field()).toHaveFocus();
    await user.keyboard('{Enter}{Enter}');
    expect(field()).toHaveFocus();
  });

  it('saves neither an empty title nor the same one', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, '   ');
    await user.keyboard('{Enter}');
    expect(field()).toHaveValue('Release notes');
    await rewrite(user, ' Release notes ');
    await user.keyboard('{Enter}');
    expect(field()).toHaveValue('Release notes');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps to one line', async () => {
    const { user } = setup();
    await user.clear(field());
    await user.click(field());
    await user.paste('One\nTwo\r\nThree');
    expect(field()).toHaveValue('One Two Three');
  });

  it('leaves the keys of an input method alone', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, 'Changelog');
    act(() => {
      field().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
      );
    });
    expect(field()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('leaves the Enter that ends a composition in Safari alone', async () => {
    const { user, onValueChange } = setup();
    await rewrite(user, 'Changelog');
    fireEvent.keyDown(field(), { key: 'Enter', keyCode: 229 });
    expect(field()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('holds back a title from outside while another is being typed', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <EditableTitle value="Release notes" onValueChange={onValueChange} />,
    );
    await user.click(field());
    // Nothing typed yet: the new one shows, and leaving saves nothing.
    rerender(<EditableTitle value="Renamed" onValueChange={onValueChange} />);
    expect(field()).toHaveValue('Renamed');
    await user.type(field(), '!');
    rerender(<EditableTitle value="Renamed again" onValueChange={onValueChange} />);
    expect(field()).toHaveValue('Renamed!');
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Renamed!');
    // Controlled, and the parent did not take it.
    expect(field()).toHaveValue('Renamed again');
  });

  it('saves what was typed when it is taken off the page', async () => {
    const { user, onValueChange, unmount } = setup();
    await rewrite(user, 'Changelog');
    unmount();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Changelog');
  });

  it('cannot be changed when read-only or disabled', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onKeyDown = vi.fn();
    const { rerender } = render(
      <div onKeyDown={onKeyDown}>
        <EditableTitle readOnly defaultValue="Release notes" onValueChange={onValueChange} />
      </div>,
    );
    await user.type(field(), 'x');
    await user.keyboard('{Escape}');
    expect(field()).toHaveValue('Release notes');
    // Left for the heading as any title is, and the key goes on to whatever is
    // around: there is no edit of its own for it to take back.
    expect(heading()).toHaveFocus();
    expect(onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'Escape', defaultPrevented: false }),
    );

    rerender(<EditableTitle disabled defaultValue="Release notes" onValueChange={onValueChange} />);
    expect(field()).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('goes back to its first title when the form is reset', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Issue">
        <EditableTitle name="title" defaultValue="Release notes" />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    await rewrite(user, 'Changelog');
    await user.tab();
    expect(new FormData(form).get('title')).toBe('Changelog');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await vi.waitFor(() => expect(field()).toHaveValue('Release notes'));
    expect(new FormData(form).get('title')).toBe('Release notes');
  });

  it('runs the handlers it is given, and lets them hold a key back', async () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const { user, onValueChange } = setup({
      onChange,
      onBlur,
      onKeyDown: (event) => {
        if (event.key === 'Enter') event.preventDefault();
      },
    });
    await user.click(field());
    await user.keyboard('{Enter}');
    expect(field()).toHaveFocus();
    await user.tab();
    expect(onBlur).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
