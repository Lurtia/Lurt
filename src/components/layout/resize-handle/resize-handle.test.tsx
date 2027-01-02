import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ResizeHandle, type ResizeHandleProps } from './resize-handle';
import * as stories from './resize-handle.stories';

// Of the definition of done (docs/quality.md), these do not apply: there is no
// popup, so no Escape layer, focus trap or return; nothing is a form control,
// loads or has an error. jsdom has no layout: dragging by touch, the sizes and
// the motion are in resize-handle.e2e.ts.

const handle = () => screen.getByRole('separator', { name: 'Resize panel' });
const now = () => Number(handle().getAttribute('aria-valuenow'));

const Example = (props: Partial<ResizeHandleProps>) => (
  <ResizeHandle min={200} max={320} defaultValue={240} {...props} />
);

/** jsdom has no PointerEvent: a mouse event with its fields stands for one. */
function pointer(type: string, x: number, y = 0, button = 0) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  fireEvent(handle(), event);
}

describe('ResizeHandle', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a focusable separator with its size and limits', async () => {
    render(<Example />);
    expect(handle()).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle()).toHaveAttribute('aria-valuemin', '200');
    expect(handle()).toHaveAttribute('aria-valuemax', '320');
    expect(now()).toBe(240);
    await userEvent.tab();
    expect(handle()).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('takes another name, the element ref, its props and the caller handlers', async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <Example
        ref={ref}
        aria-label="Zmień szerokość"
        id="edge"
        className="custom"
        data-testid="edge"
        onKeyDown={onKeyDown}
      />,
    );
    const separator = screen.getByRole('separator', { name: 'Zmień szerokość' });
    expect(ref.current).toBe(separator);
    expect(separator).toHaveAttribute('id', 'edge');
    expect(separator).toHaveClass('custom');
    separator.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(separator).toHaveAttribute('aria-valuenow', '248');
  });

  it('moves with the arrows, PageUp and PageDown, Home and End, within its limits', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Example onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    handle().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(now()).toBe(248);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(now()).toBe(232);
    await userEvent.keyboard('{PageUp}');
    expect(now()).toBe(272);
    await userEvent.keyboard('{PageDown}');
    expect(now()).toBe(232);
    await userEvent.keyboard('{End}');
    expect(now()).toBe(320);
    onValueCommitted.mockClear();
    onValueChange.mockClear();
    await userEvent.keyboard('{ArrowRight}{End}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    await userEvent.keyboard('{Home}');
    expect(now()).toBe(200);
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(200);
  });

  it('leaves the arrows of the other axis to the page', async () => {
    render(<Example />);
    handle().focus();
    await userEvent.keyboard('{ArrowUp}{ArrowDown}');
    expect(now()).toBe(240);
  });

  it.each([
    ['start', '{ArrowRight}', 232],
    ['top', '{ArrowUp}', 248],
    ['bottom', '{ArrowUp}', 232],
  ] as const)(
    'on the %s edge, moves the edge the way the arrow points',
    async (side, key, size) => {
      render(<Example side={side} />);
      handle().focus();
      await userEvent.keyboard(key);
      expect(now()).toBe(size);
    },
  );

  it('mirrors right to left', async () => {
    render(<Example style={{ direction: 'rtl' }} />);
    handle().focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(now()).toBe(248);
  });

  it('goes back to the reset size on Enter and on a double click', async () => {
    const onValueCommitted = vi.fn();
    render(<Example defaultValue={300} resetValue={240} onValueCommitted={onValueCommitted} />);
    handle().focus();
    await userEvent.keyboard('{Enter}');
    expect(now()).toBe(240);
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(240);
    await userEvent.keyboard('{End}');
    await userEvent.dblClick(handle());
    expect(now()).toBe(240);
  });

  it('resets to the default size when told no other', async () => {
    render(<Example />);
    handle().focus();
    await userEvent.keyboard('{End}{Enter}');
    expect(now()).toBe(240);
  });

  it('follows a drag, and commits once where it ends', () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const onResizingChange = vi.fn();
    render(
      <Example
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
        onResizingChange={onResizingChange}
      />,
    );
    pointer('pointerdown', 500);
    expect(handle()).toHaveAttribute('data-resizing');
    expect(onResizingChange).toHaveBeenLastCalledWith(true);
    pointer('pointermove', 530);
    expect(now()).toBe(270);
    pointer('pointermove', 900);
    expect(now()).toBe(320);
    pointer('pointermove', 100);
    expect(now()).toBe(200);
    pointer('pointermove', 510);
    expect(onValueCommitted).not.toHaveBeenCalled();
    pointer('pointerup', 510);
    expect(handle()).not.toHaveAttribute('data-resizing');
    expect(onResizingChange).toHaveBeenLastCalledWith(false);
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(250);
    pointer('pointermove', 530);
    expect(now()).toBe(250);
  });

  it('commits nothing for a press that does not move, or another button', () => {
    const onValueCommitted = vi.fn();
    render(<Example onValueCommitted={onValueCommitted} />);
    pointer('pointerdown', 500);
    pointer('pointerup', 500);
    pointer('pointerdown', 500, 0, 2);
    expect(handle()).not.toHaveAttribute('data-resizing');
    pointer('pointermove', 530);
    expect(now()).toBe(240);
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it('keeps the page from selecting text during a drag, and no longer', () => {
    render(<Example />);
    const page = document.documentElement.style;
    page.userSelect = 'text';
    pointer('pointerdown', 500);
    expect(page.userSelect).toBe('none');
    pointer('pointerup', 500);
    expect(page.userSelect).toBe('text');
    page.userSelect = '';
  });

  it('gives the selection back after the last of two drags', () => {
    render(
      <>
        <Example aria-label="Left" />
        <Example aria-label="Right" />
      </>,
    );
    const press = (name: string, type: string, pointerId: number) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0 });
      Object.defineProperty(event, 'pointerId', { value: pointerId });
      fireEvent(screen.getByRole('separator', { name }), event);
    };
    // jsdom knows no second pointer.
    for (const one of screen.getAllByRole('separator')) one.setPointerCapture = vi.fn();
    const page = document.documentElement.style;
    page.userSelect = 'text';
    press('Left', 'pointerdown', 1);
    press('Right', 'pointerdown', 2);
    press('Left', 'pointerup', 1);
    expect(page.userSelect).toBe('none');
    press('Right', 'pointerup', 2);
    expect(page.userSelect).toBe('text');
    page.userSelect = '';
  });

  it('gives up a drag on Escape', async () => {
    const onValueCommitted = vi.fn();
    const onValueChange = vi.fn();
    render(<Example onValueCommitted={onValueCommitted} onValueChange={onValueChange} />);
    // The browser does this at a press.
    handle().focus();
    pointer('pointerdown', 500);
    pointer('pointermove', 540);
    await userEvent.keyboard('{Escape}');
    expect(now()).toBe(240);
    expect(onValueChange).toHaveBeenLastCalledWith(240);
    pointer('pointerup', 540);
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it('says a drag is over when it goes in the middle of one', () => {
    const onResizingChange = vi.fn();
    const { unmount } = render(<Example onResizingChange={onResizingChange} />);
    pointer('pointerdown', 500);
    unmount();
    expect(onResizingChange).toHaveBeenLastCalledWith(false);
  });

  it('stays put when a controlling parent refuses', async () => {
    const onValueChange = vi.fn();
    render(<Example value={260} onValueChange={onValueChange} />);
    handle().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(268);
    expect(now()).toBe(260);
  });

  it('follows a controlling parent, and clamps what it gives', () => {
    const { rerender } = render(<Example value={100} />);
    expect(now()).toBe(200);
    rerender(<Example value={999} />);
    expect(now()).toBe(320);
  });

  it('starts at the smallest size with no value', () => {
    render(<ResizeHandle min={200} max={320} />);
    expect(now()).toBe(200);
  });

  it('does nothing while disabled', async () => {
    const onValueChange = vi.fn();
    render(<Example disabled onValueChange={onValueChange} />);
    expect(handle()).toHaveAttribute('aria-disabled', 'true');
    await userEvent.tab();
    expect(handle()).not.toHaveFocus();
    pointer('pointerdown', 500);
    pointer('pointermove', 530);
    await userEvent.dblClick(handle());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('works in Strict Mode', () => {
    function Controlled() {
      const [size, setSize] = useState(240);
      return <Example value={size} onValueChange={setSize} />;
    }
    render(
      <StrictMode>
        <Controlled />
      </StrictMode>,
    );
    pointer('pointerdown', 500);
    pointer('pointermove', 530);
    expect(now()).toBe(270);
  });
});
