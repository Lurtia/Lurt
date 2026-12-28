'use client';

import { useMemo, useState, type FormEvent } from 'react';

import { Popover, PopoverContent } from '../../overlays/popover';
import { Button } from '../button';
import type { EditorLabels } from '../editor/labels';
import { TextField } from '../text-field';
import { linkAddress } from './link-address';

function LinkForm({
  href,
  labels,
  onApply,
  onRemove,
}: {
  href: string;
  labels: EditorLabels;
  onApply: (href: string) => void;
  onRemove: () => void;
}) {
  const [typed, setTyped] = useState(href);
  const [invalid, setInvalid] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Out of the portal React would hand it on to a form around the editor.
    event.stopPropagation();
    const address = linkAddress(typed);
    if (address) onApply(address);
    else setInvalid(true);
  };
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <TextField
        label={labels.linkAddress}
        type="url"
        value={typed}
        onValueChange={(next) => {
          setTyped(next);
          setInvalid(false);
        }}
        error={invalid ? labels.linkInvalid : undefined}
      />
      <div className="flex flex-wrap justify-end gap-2">
        {href ? (
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            {labels.linkRemove}
          </Button>
        ) : null}
        <Button type="submit" size="sm">
          {labels.linkApply}
        </Button>
      </div>
    </form>
  );
}

/** The address of the link at the caret, asked for beside the text. */
export function LinkPopover({
  open,
  href,
  rect,
  labels,
  onClose,
  onApply,
  onRemove,
}: {
  open: boolean;
  /** The address the text has, or `''`. */
  href: string;
  /** The box of the selected text, in the viewport. */
  rect: () => DOMRect;
  labels: EditorLabels;
  onClose: () => void;
  onApply: (href: string) => void;
  onRemove: () => void;
}) {
  const anchor = useMemo(() => ({ getBoundingClientRect: rect }), [rect]);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <PopoverContent
        arrow={false}
        placement="bottom"
        align="start"
        anchor={anchor}
        aria-label={labels.link}
        finalFocus={false}
      >
        <LinkForm href={href} labels={labels} onApply={onApply} onRemove={onRemove} />
      </PopoverContent>
    </Popover>
  );
}
