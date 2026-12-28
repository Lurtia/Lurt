'use client';

import { Field } from '@base-ui/react/field';
import { CircleX } from 'lucide-react';
import type { ReactNode, Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence, usePresence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { AutoHeight } from '../field/auto-height';
import { useErrorAnnouncement } from '../field/use-error-announcement';
import { withoutCounts } from '../field/without-counts';
import { present } from './present';

const message = 'col-start-1 row-start-1 pt-2.5 text-danger motion-fade';

/** The icon and the text of one message. A text that changes cross-fades. */
const content = (text: ReactNode) => (
  <span className="flex gap-1.5">
    {/* 14px on a 16px line. */}
    <CircleX aria-hidden className="mt-px size-3.5 shrink-0" />
    <span className="min-w-0">
      <Crossfade swapKey={typeof text === 'string' ? `text:${withoutCounts(text)}` : 'node'}>
        {text}
      </Crossfade>
    </span>
  </span>
);

/**
 * The one message of a group, inside its `Field.Root`: the `error` of the group,
 * or else what a `Form` or the browser's validation reports. It fades and the
 * space for it eases open. A new message is announced.
 */
export function GroupMessage({ error }: { error: ReactNode }) {
  const invalid = present(error);
  const hasMessage = invalid && error !== true;
  // An `error` takes over from the reported message and hands back to it with a
  // fade both ways.
  const reported = usePresence(!invalid);
  const messages = useErrorAnnouncement();

  return (
    <AutoHeight>
      <div ref={messages} className="grid text-body-xs">
        {reported.mounted ? (
          <Field.Error
            ref={reported.ref as Ref<HTMLDivElement>}
            data-field-error=""
            data-leaving={invalid ? '' : undefined}
            className={cn(message, reported.status && 'opacity-0')}
            render={({ children, ...props }) => <div {...props}>{content(children)}</div>}
          />
        ) : null}
        <Presence present={hasMessage}>
          <Field.Description data-field-error="" className={message}>
            {content(error)}
          </Field.Description>
        </Presence>
      </div>
    </AutoHeight>
  );
}
