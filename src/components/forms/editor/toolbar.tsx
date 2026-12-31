'use client';

// The toolbar of both editors: one tab stop, and the arrows move within it.

import { Toolbar } from '@base-ui/react/toolbar';
import { Fragment, useCallback, type ReactElement, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Tooltip, TooltipProvider } from '../../overlays/tooltip';
import { IconButton } from '../button/icon-button';
import { mutedEndButton } from '../field/end-button';
import { Toggle } from '../toggle';

export interface ToolbarItem {
  key: string;
  label: string;
  icon: ReactNode;
  /** Makes it a toggle that shows whether the text at the caret has the format. */
  pressed?: boolean | undefined;
  disabled?: boolean | undefined;
  /** For `aria-keyshortcuts`, such as 'Control+B Meta+B'. */
  shortcut?: string | undefined;
  onPress?: (() => void) | undefined;
  /** Puts something around the button, such as a popover it triggers. */
  wrap?: ((button: ReactElement) => ReactNode) | undefined;
}

function Button({ item, disabled }: { item: ToolbarItem; disabled: boolean }) {
  const { label, icon, pressed, shortcut, onPress, wrap } = item;
  const shared = {
    'aria-label': label,
    'aria-keyshortcuts': shortcut,
    'data-tool': item.key,
  };
  const button = (
    <Toolbar.Button
      disabled={disabled || item.disabled}
      render={
        pressed === undefined ? (
          <IconButton
            {...shared}
            variant="ghost"
            className={cn(mutedEndButton, 'text-text')}
            onClick={onPress}
          >
            {icon}
          </IconButton>
        ) : (
          <Toggle
            {...shared}
            size="sm"
            icon={icon}
            pressed={pressed}
            onPressedChange={() => onPress?.()}
          />
        )
      }
    />
  );
  const withTooltip = <Tooltip label={label}>{button}</Tooltip>;
  return wrap ? wrap(withTooltip) : withTooltip;
}

/**
 * Fades out a line between groups that a wrapping toolbar has left at the start
 * or the end of a row, where it stands between nothing. It keeps its room, so
 * the rows stay as they are.
 */
function hideLooseLines(toolbar: HTMLElement) {
  for (const line of toolbar.querySelectorAll<HTMLElement>('[role="separator"]')) {
    const { offsetTop: top, offsetHeight: height } = line;
    const apart = (other: Element | null) =>
      other instanceof HTMLElement &&
      (other.offsetTop >= top + height || other.offsetTop + other.offsetHeight <= top);
    line.toggleAttribute(
      'data-loose',
      apart(line.previousElementSibling) || apart(line.nextElementSibling),
    );
  }
}

export function EditorToolbar({
  label,
  groups,
  disabled = false,
  controls,
  className,
}: {
  label: string;
  /** Buttons that belong together; a line stands between the groups. */
  groups: readonly (readonly ToolbarItem[])[];
  disabled?: boolean;
  /** The id of the text the buttons work on. */
  controls: string;
  className?: string;
}) {
  const shown = groups.filter((group) => group.length > 0);
  // Which buttons there are decides where the rows end, as the width does.
  const count = shown.flat().length;
  const rows = useCallback(
    (toolbar: HTMLElement | null) => {
      if (!toolbar || typeof ResizeObserver !== 'function') return;
      const observer = new ResizeObserver(() => hideLooseLines(toolbar));
      observer.observe(toolbar);
      hideLooseLines(toolbar);
      return () => observer.disconnect();
    },
    [count],
  );
  return (
    <TooltipProvider>
      <Toolbar.Root
        ref={rows}
        aria-label={label}
        aria-controls={controls}
        className={cn('flex min-w-0 flex-wrap items-center gap-0.5', className)}
        // The caret and the selection stay in the text.
        onMouseDown={(event) => event.preventDefault()}
      >
        {shown.map((group, index) => (
          <Fragment key={group[0]!.key}>
            {index > 0 ? (
              <Toolbar.Separator
                orientation="vertical"
                className="mx-1 h-4 w-px shrink-0 bg-line motion-state data-loose:opacity-0 forced-colors:bg-[CanvasText]"
              />
            ) : null}
            {group.map((item) => (
              <Button key={item.key} item={item} disabled={disabled} />
            ))}
          </Fragment>
        ))}
      </Toolbar.Root>
    </TooltipProvider>
  );
}
