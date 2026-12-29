'use client';

import { FileText, X } from 'lucide-react';
import type { MouseEvent } from 'react';

import { cn } from '../../../lib/cn';
import { IconButton } from '../../forms/button/icon-button';
import { quietButton } from './quiet-button';

/** A file waiting to be sent (54). */
export function AttachmentPill({
  name,
  removeLabel,
  disabled,
  onRemove,
}: {
  name: string;
  removeLabel: string;
  disabled: boolean;
  onRemove: (event: MouseEvent<HTMLElement>) => void;
}) {
  return (
    <div
      data-attachment=""
      className={cn(
        'flex h-11 max-w-full min-w-0 items-center gap-2 rounded-control bg-row ps-3.5 pe-2',
        // Forced colours drop the fill, which is its only edge.
        'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
      )}
    >
      <span aria-hidden className="shrink-0 text-accent [&_svg]:size-4.5">
        <FileText />
      </span>
      {/* The whole name is in the name of the button and in the hint. */}
      <span title={name} className="min-w-0 truncate text-label-sm text-text">
        {name}
      </span>
      <IconButton
        aria-label={`${removeLabel} ${name}`}
        variant="ghost"
        className={quietButton}
        disabled={disabled}
        // A pointer does not take focus from the text, and a phone keeps its
        // keyboard up.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onRemove}
      >
        <X />
      </IconButton>
    </div>
  );
}
