'use client';

import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';

import { MenuKindContext } from './menu-context';

/**
 * A menu on right click or long press. Its popup and items are the ones of a
 * dropdown: MenuContent, MenuItem and the rest.
 */
export function ContextMenu(props: BaseContextMenu.Root.Props) {
  return (
    <MenuKindContext value="context">
      <BaseContextMenu.Root {...props} />
    </MenuKindContext>
  );
}

/** The area that answers a right click. */
export const ContextMenuTrigger = BaseContextMenu.Trigger;
