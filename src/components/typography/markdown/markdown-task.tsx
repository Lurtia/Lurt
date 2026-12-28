'use client';

import { Checkbox } from '../../forms/checkbox/checkbox';
import { setTask } from './plugins';

/** The box of a task. It can be ticked when somebody listens for the new text. */
export function MarkdownTask({
  checked,
  name,
  markdown,
  offset,
  onToggle,
}: {
  checked: boolean;
  name: string;
  markdown: string;
  offset: number | undefined;
  onToggle: ((markdown: string) => void) | undefined;
}) {
  const able = onToggle !== undefined && offset !== undefined;
  return (
    <Checkbox
      className="me-2 inline-flex translate-y-[3px] align-baseline"
      aria-label={name || 'Task'}
      checked={checked}
      readOnly={!able}
      onCheckedChange={(next) => {
        if (!able) return;
        const changed = setTask(markdown, offset, next);
        if (changed !== null) onToggle(changed);
      }}
    />
  );
}
