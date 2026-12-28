import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent } from '../../overlays/modal/modal';
import { indexAt, move, reconcile, shiftOf, slotOffset } from './order';
import { SortableItem, SortableList, type SortableListProps } from './sortable-list';
import * as stories from './sortable-list.stories';

const names = ['Design', 'Build', 'Ship'];

function Example({ items = names, ...props }: SortableListProps & { items?: string[] }) {
  return (
    <SortableList aria-label="Tasks" {...props}>
      {items.map((name) => (
        <SortableItem key={name} value={name}>
          {name}
        </SortableItem>
      ))}
    </SortableList>
  );
}

const rows = () => screen.queryAllByRole('listitem').map((row) => row.textContent);
const handle = (name: string) => screen.getByRole('button', { name: `Reorder ${name}` });
const said = () => screen.getByRole('status').textContent;

describe('the order', () => {
  it('keeps what is named and fits the rest in after its neighbour', () => {
    expect(reconcile([], ['a', 'b'])).toEqual(['a', 'b']);
    expect(reconcile(['c', 'a'], ['a', 'b', 'c'])).toEqual(['c', 'a', 'b']);
    expect(reconcile(['b', 'a'], ['new', 'a', 'b'])).toEqual(['new', 'b', 'a']);
    expect(reconcile(['b', 'gone', 'a'], ['a', 'b'])).toEqual(['b', 'a']);
    expect(move(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });

  it('finds where a dragged item lands, for rows of any height', () => {
    // 40, 100 and 40 high with a gap of 2.
    const layout = { tops: [0, 42, 144], heights: [40, 100, 40] };
    expect(indexAt(layout, 0, 0)).toBe(0);
    expect(indexAt(layout, 0, 51)).toBe(0);
    expect(indexAt(layout, 0, 53)).toBe(1);
    expect(indexAt(layout, 0, 130)).toBe(2);
    expect(indexAt(layout, 2, -100)).toBe(1);
    expect(indexAt(layout, 2, -130)).toBe(0);
    expect(slotOffset(layout, 0, 2)).toBe(144);
    expect(slotOffset(layout, 2, 0)).toBe(-144);
    expect(shiftOf(layout, 1, 0, 2)).toBe(-42);
    expect(shiftOf(layout, 0, 2, 0)).toBe(42);
    expect(shiftOf(layout, 0, 1, 2)).toBe(0);
  });
});

describe('SortableList', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named list whose handles say what they move and how', () => {
    render(<Example />);
    expect(screen.getByRole('list', { name: 'Tasks' })).toBeInTheDocument();
    expect(rows()).toEqual(names);
    expect(handle('Design')).toHaveAttribute('type', 'button');
    expect(handle('Design')).toHaveAccessibleDescription(/press Space or Enter/);
  });

  it('takes a label for content that does not name itself', () => {
    render(
      <SortableList aria-label="People">
        <SortableItem value="ada" label="Ada">
          <img src="/ada.png" alt="" />
        </SortableItem>
      </SortableList>,
    );
    expect(handle('Ada')).toBeInTheDocument();
  });

  it('moves an item by keys and keeps focus on it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.tab();
    expect(handle('Design')).toHaveFocus();

    await user.keyboard(' ');
    expect(said()).toBe('Picked up Design, position 1 of 3.');
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(said()).toBe('Design moved to position 3 of 3.');
    expect(rows()).toEqual(names);
    expect(onValueChange).not.toHaveBeenCalled();

    await user.keyboard(' ');
    expect(rows()).toEqual(['Build', 'Ship', 'Design']);
    expect(said()).toBe('Design dropped at position 3 of 3.');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['Build', 'Ship', 'Design'], {
      value: 'Design',
      from: 0,
      to: 2,
    });
    expect(handle('Design')).toHaveFocus();
  });

  it('goes to the ends with Home and End, and drops with Enter', async () => {
    const user = userEvent.setup();
    render(<Example />);
    handle('Build').focus();
    await user.keyboard('{Enter}{Home}{Enter}');
    expect(rows()).toEqual(['Build', 'Design', 'Ship']);
    await user.keyboard('{Enter}{End}{Enter}');
    expect(rows()).toEqual(['Design', 'Ship', 'Build']);
  });

  it('puts an item back with Escape, and when focus is taken away', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    handle('Design').focus();
    await user.keyboard(' {End}{Escape}');
    expect(said()).toBe('Reordering cancelled. Design is back at position 1 of 3.');
    await user.keyboard(' {End}');
    fireEvent.blur(handle('Design'));
    expect(said()).toMatch(/cancelled/);
    expect(rows()).toEqual(names);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('drops when Tab moves on', async () => {
    const user = userEvent.setup();
    render(<Example />);
    handle('Design').focus();
    await user.keyboard(' {ArrowDown}');
    await user.tab();
    expect(rows()).toEqual(['Build', 'Design', 'Ship']);
  });

  it('does not move without a pick-up', async () => {
    const user = userEvent.setup();
    render(<Example />);
    handle('Design').focus();
    await user.keyboard('{ArrowDown}{End}');
    expect(rows()).toEqual(names);
  });

  it('moves by two clicks: on a handle, then on where to go', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(handle('Design'));
    await user.click(screen.getByText('Ship'));
    expect(rows()).toEqual(['Build', 'Ship', 'Design']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('drops where it is when its handle is clicked again', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.dblClick(handle('Design'));
    expect(said()).toBe('Design dropped at position 1 of 3.');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the order its owner holds, also when the owner refuses a change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example value={['Ship', 'Design', 'Build']} onValueChange={onValueChange} />);
    expect(rows()).toEqual(['Ship', 'Design', 'Build']);
    handle('Ship').focus();
    await user.keyboard(' {End} ');
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(rows()).toEqual(['Ship', 'Design', 'Build']);
  });

  it('follows an owner that accepts', async () => {
    const user = userEvent.setup();
    function Owner() {
      const [value, setValue] = useState(names);
      return (
        <>
          <Example value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue([...names].reverse())}>
            Reverse
          </button>
        </>
      );
    }
    render(<Owner />);
    handle('Design').focus();
    await user.keyboard(' {End} ');
    expect(rows()).toEqual(['Build', 'Ship', 'Design']);
    await user.click(screen.getByRole('button', { name: 'Reverse' }));
    expect(rows()).toEqual(['Ship', 'Build', 'Design']);
  });

  it('begins with a default order and keeps its own after items come and go', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example defaultValue={['Ship', 'Build', 'Design']} />);
    expect(rows()).toEqual(['Ship', 'Build', 'Design']);
    handle('Ship').focus();
    await user.keyboard(' {End} ');
    rerender(<Example items={['Design', 'Plan', 'Build', 'Ship']} />);
    await waitFor(() => expect(rows()).toEqual(['Build', 'Design', 'Plan', 'Ship']));
    rerender(<Example items={['Design', 'Ship']} />);
    await waitFor(() => expect(rows()).toEqual(['Design', 'Ship']));
  });

  it('gives a drag up when the items change under it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Example onValueChange={onValueChange} />);
    handle('Design').focus();
    await user.keyboard(' {ArrowDown}');
    rerender(<Example items={['Design', 'Build']} onValueChange={onValueChange} />);
    await user.keyboard(' ');
    expect(said()).toBe('Picked up Design, position 1 of 2.');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('drops the item when the release never reaches the page', async () => {
    render(<Example />);
    const row = handle('Design').closest('li')!;
    const at = (clientY: number, buttons: number) => ({
      pointerId: 1,
      isPrimary: true,
      button: 0,
      buttons,
      clientY,
    });
    fireEvent.pointerDown(handle('Design'), at(0, 1));
    fireEvent.pointerMove(window, at(20, 1));
    expect(row).toHaveAttribute('data-lifted');
    fireEvent.pointerMove(window, at(30, 0));
    await waitFor(() => expect(row).not.toHaveAttribute('data-lifted'));
  });

  it('turns off as a whole, or item by item', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example disabled />);
    for (const name of names) expect(handle(name)).toBeDisabled();
    rerender(
      <SortableList aria-label="Tasks">
        <SortableItem value="a" disabled>
          Fixed
        </SortableItem>
        <SortableItem value="b">Free</SortableItem>
      </SortableList>,
    );
    await waitFor(() => expect(rows()).toEqual(['Fixed', 'Free']));
    expect(handle('Fixed')).toBeDisabled();
    handle('Free').focus();
    await user.keyboard(' {Home} ');
    expect(rows()).toEqual(['Free', 'Fixed']);
  });

  it('does not close the dialog around it with its Escape', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Modal open onOpenChange={onOpenChange}>
        <ModalContent title="Order">
          <Example />
        </ModalContent>
      </Modal>,
    );
    // After the dialog has taken focus in.
    await waitFor(() =>
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement),
    );
    handle('Design').focus();
    await user.keyboard(' {Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalled();
  });

  it('speaks other words', async () => {
    const user = userEvent.setup();
    render(<Example labels={{ handle: 'Przenieś', pickedUp: (item) => `Podniesiono ${item}` }} />);
    screen.getByRole('button', { name: 'Przenieś Design' }).focus();
    await user.keyboard(' ');
    expect(said()).toBe('Podniesiono Design');
  });

  it('forwards refs, attributes and handlers', async () => {
    const user = userEvent.setup();
    const list = createRef<HTMLUListElement>();
    const item = createRef<HTMLLIElement>();
    const onClickCapture = vi.fn();
    render(
      <SortableList
        ref={list}
        aria-label="Tasks"
        className="max-w-sm"
        data-x="1"
        onClickCapture={onClickCapture}
      >
        <SortableItem ref={item} value="a" className="min-h-10" data-y="2">
          Design
        </SortableItem>
      </SortableList>,
    );
    expect(list.current).toHaveAttribute('data-x', '1');
    expect(list.current).toHaveClass('max-w-sm');
    expect(item.current).toHaveAttribute('data-y', '2');
    expect(item.current).toHaveClass('min-h-10');
    await user.click(screen.getByText('Design'));
    expect(onClickCapture).toHaveBeenCalled();
  });

  it('works with no items, and in Strict Mode', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <SortableList aria-label="Empty" />
        <Example />
      </StrictMode>,
    );
    handle('Design').focus();
    await user.keyboard(' {ArrowDown} ');
    expect(screen.getAllByRole('list')[1]!.textContent).toBe('BuildDesignShip');
  });

  it('is accessible with an item picked up', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(handle('Design'));
    await expectNoA11yViolations();
  });
});
