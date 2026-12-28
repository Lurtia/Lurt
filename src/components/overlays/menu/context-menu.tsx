'use client';

import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { useContext, useRef } from 'react';

import { cn } from '../../../lib/cn';
import { ContextKeyboardContext, MenuKindContext } from './menu-context';

/**
 * A menu on right click, long press or Shift+F10. Its popup and items are the
 * ones of a dropdown: MenuContent, MenuItem and the rest.
 */
export function ContextMenu(props: BaseContextMenu.Root.Props) {
  const openedByKeyboard = useRef(false);
  return (
    <MenuKindContext value="context">
      <ContextKeyboardContext value={openedByKeyboard}>
        <BaseContextMenu.Root {...props} />
      </ContextKeyboardContext>
    </MenuKindContext>
  );
}

export interface ContextMenuTriggerProps
  extends Omit<BaseContextMenu.Trigger.Props, 'className'> {
  /** Added to the area's classes. */
  className?: string;
}

/**
 * The area that answers a right click. It is a Tab stop, so that the keyboard
 * reaches its menu; pass `tabIndex={-1}` when something inside it takes focus.
 */
export function ContextMenuTrigger({
  className,
  onKeyDown,
  onContextMenu,
  onPointerDown,
  ...props
}: ContextMenuTriggerProps) {
  const openedByKeyboard = useContext(ContextKeyboardContext);
  const fromKeyboard = useRef<Event | null>(null);
  return (
    <BaseContextMenu.Trigger
      tabIndex={0}
      {...props}
      className={cn(
        'outline-none motion-state focus-visible:shadow-focus-accent',
        'forced-colors:focus-visible:[outline:2px_solid_Highlight]',
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const asks = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
        if (!asks || event.defaultPrevented) return;
        // Not every system sends `contextmenu` for these keys (macOS does not),
        // so send it ourselves, from the middle of what has focus.
        event.preventDefault();
        const target = event.target as Element;
        const box = target.getBoundingClientRect();
        fromKeyboard.current = new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: box.x + box.width / 2,
          clientY: box.y + box.height / 2,
        });
        target.dispatchEvent(fromKeyboard.current);
      }}
      onContextMenu={(event) => {
        if (openedByKeyboard) {
          openedByKeyboard.current = event.nativeEvent === fromKeyboard.current;
        }
        onContextMenu?.(event);
      }}
      onPointerDown={(event) => {
        // A long press opens without `contextmenu`.
        if (openedByKeyboard) openedByKeyboard.current = false;
        onPointerDown?.(event);
      }}
    />
  );
}
