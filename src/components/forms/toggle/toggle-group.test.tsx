import { DirectionProvider } from '@base-ui/react/direction-provider';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Toggle } from './toggle';
import { ToggleGroup, type ToggleGroupProps } from './toggle-group';
import * as stories from './toggle-group.stories';

const pressed = () =>
  screen
    .queryAllByRole('button', { pressed: true })
    .map((button) => button.textContent ?? button.getAttribute('aria-label'));

function Views(props: ToggleGroupProps) {
  return (
    <ToggleGroup aria-label="View" {...props}>
      <Toggle value="list">List</Toggle>
      <Toggle value="board">Board</Toggle>
      <Toggle value="calendar">Calendar</Toggle>
    </ToggleGroup>
  );
}

const button = (name: string) => screen.getByRole('button', { name });

describe('ToggleGroup', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named group of toggle buttons', async () => {
    render(<Views />);
    expect(screen.getByRole('group', { name: 'View' })).toContainElement(button('List'));
    await expectNoA11yViolations();
  });

  it('keeps one pressed at a time, which a second click releases', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Views defaultValue={['list']} onValueChange={onValueChange} />);
    expect(pressed()).toEqual(['List']);

    await user.click(button('Board'));
    expect(pressed()).toEqual(['Board']);
    await user.click(button('Board'));
    expect(pressed()).toEqual([]);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([['board'], []]);
  });

  it('keeps any number pressed with multiple', async () => {
    const user = userEvent.setup();
    render(<Views multiple />);
    await user.click(button('List'));
    await user.click(button('Calendar'));
    expect(pressed()).toEqual(['List', 'Calendar']);
  });

  it('stays at a controlled value the parent does not change', async () => {
    const onValueChange = vi.fn();
    render(<Views value={['list']} onValueChange={onValueChange} />);
    await userEvent.click(button('Board'));
    expect(onValueChange).toHaveBeenCalledWith(['board'], expect.anything());
    expect(pressed()).toEqual(['List']);
  });

  it('follows a controlled value', async () => {
    function Controlled() {
      const [value, setValue] = useState<string[]>([]);
      return <Views value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    await userEvent.click(button('Board'));
    expect(pressed()).toEqual(['Board']);
  });

  it('is one tab stop, moved along with arrows, Home and End', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Views />
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(button('List')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(button('Board')).toHaveFocus();
    await user.keyboard('{End}');
    expect(button('Calendar')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(button('List')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(button('Calendar')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(button('List')).toHaveFocus();
    // Moving does not press.
    expect(pressed()).toEqual([]);
    await user.keyboard(' ');
    expect(pressed()).toEqual(['List']);
    await user.tab();
    expect(button('After')).toHaveFocus();
  });

  it('moves with the up and down arrows when vertical', async () => {
    const user = userEvent.setup();
    render(<Views orientation="vertical" />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(button('Board')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(button('List')).toHaveFocus();
  });

  it('turns the arrows around right to left', async () => {
    const user = userEvent.setup();
    render(
      <DirectionProvider direction="rtl">
        <Views />
      </DirectionProvider>,
    );
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(button('Board')).toHaveFocus();
  });

  it('is disabled as a whole', async () => {
    render(<Views disabled />);
    for (const toggle of screen.getAllByRole('button')) expect(toggle).toBeDisabled();
  });

  it('skips a disabled toggle with the arrows', async () => {
    const user = userEvent.setup();
    render(
      <ToggleGroup aria-label="View">
        <Toggle value="list">List</Toggle>
        <Toggle value="board" disabled>
          Board
        </Toggle>
        <Toggle value="calendar">Calendar</Toggle>
      </ToggleGroup>,
    );
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(button('Calendar')).toHaveFocus();
  });

  it.each([
    ['sm', 'min-h-6'],
    ['md', 'min-h-8'],
    ['lg', 'min-h-10'],
  ] as const)('gives a %s group toggles one size down', (size, height) => {
    render(<Views size={size} />);
    expect(button('List')).toHaveClass(height);
    expect(button('List')).not.toHaveClass('border');
  });

  it.each(['joined', 'separate'] as const)(
    'gives a toggle of a %s group its look, not the toggle’s own',
    (type) => {
      render(
        <ToggleGroup aria-label="View" variant={type} size="md">
          <Toggle value="list">List</Toggle>
          <Toggle value="board" variant={type === 'joined' ? 'outline' : 'ghost'} size="lg">
            Board
          </Toggle>
        </ToggleGroup>,
      );
      expect(button('Board').className).toBe(button('List').className);
    },
  );

  it('outlines the toggles of a separate group', () => {
    render(<Views variant="separate" />);
    expect(button('List')).toHaveClass('border', 'min-h-6');
    expect(screen.getByRole('group')).toHaveClass('gap-2');
    expect(screen.getByRole('group')).not.toHaveClass('bg-row');
  });

  it('passes the ref, classes, attributes and handlers to the group', async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    const onClick = vi.fn();
    render(
      <Views
        ref={ref}
        className="gap-4"
        id="view"
        data-testid="group"
        onKeyDown={onKeyDown}
        onClick={onClick}
      />,
    );
    const group = screen.getByTestId('group');
    expect(ref.current).toBe(group);
    expect(group).toHaveClass('gap-4');
    expect(group).not.toHaveClass('gap-0.5');
    expect(group).toHaveAttribute('id', 'view');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(onKeyDown).toHaveBeenCalled();
    expect(button('Board')).toHaveFocus();
    await userEvent.click(button('List'));
    expect(onClick).toHaveBeenCalled();
  });

  function Removable({ strict = false }: { strict?: boolean }) {
    const [hidden, setHidden] = useState<string[]>([]);
    const views = ['List', 'Board', 'Calendar'].filter((view) => !hidden.includes(view));
    const group = (
      <ToggleGroup aria-label="View">
        {views.map((view) => (
          <Toggle
            key={view}
            value={view}
            onKeyDown={(event) => {
              if (event.key === 'Delete') setHidden((now) => [...now, view]);
            }}
          >
            {view}
          </Toggle>
        ))}
      </ToggleGroup>
    );
    return strict ? <StrictMode>{group}</StrictMode> : group;
  }

  it.each([false, true])(
    'hands focus on when the focused toggle is removed (strict: %s)',
    async (strict) => {
      const user = userEvent.setup();
      render(<Removable strict={strict} />);
      await user.tab();
      await user.keyboard('{Delete}');
      await waitFor(() => expect(screen.getAllByRole('button')).toHaveLength(2));
      expect(button('Board')).toHaveFocus();
      // The last one hands it back to the one before.
      await user.keyboard('{End}{Delete}');
      await waitFor(() => expect(screen.getAllByRole('button')).toHaveLength(1));
      expect(button('Board')).toHaveFocus();
    },
  );

  it('tells apart the toggles of a fragment', async () => {
    const user = userEvent.setup();
    const group = (board: boolean) => (
      <ToggleGroup aria-label="View">
        <>
          {board ? <Toggle value="board">Board</Toggle> : null}
          <Toggle value="list">List</Toggle>
        </>
      </ToggleGroup>
    );
    const { rerender } = render(group(true));
    const list = button('List');
    await user.click(list);
    rerender(group(false));
    await waitFor(() => expect(screen.getAllByRole('button')).toHaveLength(1));
    // The one that stays is the same element, still pressed.
    expect(button('List')).toBe(list);
    expect(pressed()).toEqual(['List']);
  });

  it('takes one that joins', () => {
    const { rerender } = render(
      <ToggleGroup aria-label="View">
        <Toggle value="list">List</Toggle>
      </ToggleGroup>,
    );
    rerender(
      <ToggleGroup aria-label="View">
        <Toggle value="list">List</Toggle>
        <Toggle value="board">Board</Toggle>
      </ToggleGroup>,
    );
    expect(screen.getAllByRole('button').map((toggle) => toggle.textContent)).toEqual([
      'List',
      'Board',
    ]);
  });

  it('holds nothing and hundreds', () => {
    render(
      <>
        <ToggleGroup aria-label="None" />
        <ToggleGroup aria-label="Many">
          {Array.from({ length: 300 }, (_, index) => (
            <Toggle key={index} value={String(index)}>
              {index}
            </Toggle>
          ))}
        </ToggleGroup>
      </>,
    );
    expect(screen.getByRole('group', { name: 'None' })).toBeEmptyDOMElement();
    expect(screen.getAllByRole('button')).toHaveLength(300);
  });
});

describe('ToggleGroup in a shadow root', () => {
  it('hands focus on when the focused toggle is removed', async () => {
    const group = (board: boolean) => (
      <ToggleGroup aria-label="View">
        {board ? <Toggle value="board">Board</Toggle> : null}
        <Toggle value="list">List</Toggle>
      </ToggleGroup>
    );
    const view = renderInShadow(group(true));
    view.getByRole('button', { name: 'Board' }).focus();
    view.rerender(group(false));
    await waitFor(() =>
      expect(hasFocus(view.getByRole('button', { name: 'List' }))).toBe(true),
    );
  });
});
