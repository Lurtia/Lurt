'use client';

// The buttons of the app's own inside an editor, in a row under the text.

import { Children, type ReactNode } from 'react';

import { Presence } from '../../../lib/presence';
import { AutoHeight } from '../field/auto-height';

export function ActionsRow({ children }: { children: ReactNode }) {
  // `false` and `''` draw nothing, so they make no row.
  const present = Children.toArray(children).some((part) => part !== '');
  return (
    <AutoHeight>
      <Presence present={present}>
        <div
          data-editor-actions=""
          className="flex flex-wrap items-center justify-end gap-2 px-2 pt-1 pb-2 motion-fade"
        >
          {children}
        </div>
      </Presence>
    </AutoHeight>
  );
}
