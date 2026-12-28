'use client';

import { useId, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Checkbox, type CheckboxProps } from '../checkbox';
import { AutoHeight } from '../field/auto-height';
import { present } from './present';

/**
 * Takes the props of a `Checkbox`, but for its size: a tile's box is 20px. As
 * there, `ref`, `style`, `data-*`, `aria-*` and handlers go on the control.
 */
export interface CheckboxTileProps extends Omit<CheckboxProps, 'size' | 'label'> {
  /** Names the checkbox. */
  label: ReactNode;
  /**
   * Short text at the end of the tile, such as a price. It is read after the
   * description.
   */
  meta?: ReactNode;
  /** Goes on the tile; other props go on the control. */
  className?: string;
}

/**
 * A checkbox on a tile, all of which toggles it. The tile is filled according to
 * the state of the box.
 */
export function CheckboxTile({
  className,
  label,
  meta,
  disabled,
  'aria-describedby': describedBy,
  ...props
}: CheckboxTileProps) {
  const metaId = useId();
  const hasMeta = present(meta);
  const described = [hasMeta && metaId, describedBy].filter(Boolean).join(' ');

  return (
    <div
      className={cn(
        'checkbox-tile group/checkbox-tile relative rounded-[20px]',
        'has-data-disabled:cursor-not-allowed',
        className,
      )}
    >
      {/* Text that wraps anew, around a longer meta say, eases the height. */}
      <AutoHeight>
        <div className="flex items-center px-4 py-3">
          <Checkbox
            {...props}
            {...(disabled !== undefined && { disabled })}
            {...(described && { 'aria-describedby': described })}
            size="md"
            label={label}
            // Static, so that its overlay, and with it the label, covers the tile.
            className="static min-w-0 flex-1 after:absolute after:inset-0"
          />
          <Presence present={hasMeta}>
            {/* The space before it is its own, to leave with it. */}
            <span
              id={metaId}
              aria-disabled={disabled || undefined}
              className="max-w-2/5 min-w-0 ps-3 text-end wrap-anywhere motion-fade"
            >
              <span
                className={cn(
                  'block text-label-sm text-text-muted motion-state',
                  'group-has-data-disabled/checkbox-tile:text-disabled-text',
                  'forced-colors:group-has-data-disabled/checkbox-tile:text-[GrayText]',
                )}
              >
                <Crossfade swapKey={typeof meta === 'string' ? `text:${meta}` : 'node'}>
                  {meta}
                </Crossfade>
              </span>
            </span>
          </Presence>
        </div>
      </AutoHeight>
    </div>
  );
}
