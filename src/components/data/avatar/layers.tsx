'use client';

// Content that replaces other content in one spot: the new one fades in over the
// old one as it fades out.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { Presence } from '../../../lib/presence';

interface LayerProps extends ComponentProps<'span'> {
  id: string;
  /** Called once the layer has left the DOM. */
  onGone: (id: string) => void;
}

function Layer({ id, onGone, ...props }: LayerProps) {
  useEffect(() => () => onGone(id), [id, onGone]);
  return <span {...props} />;
}

export interface LayersProps {
  /** A new id is new content. null: nothing, and what was there fades out. */
  id: string | null;
  /** Fade new content in; turn off where it fades itself in. @default true */
  appear?: boolean;
  /** Write each layer's id on it, as `data-layer`. */
  marked?: boolean;
  /** For each layer. */
  dir?: 'auto' | undefined;
  /** Called with the id of content that has faded out. */
  onGone?: (id: string) => void;
  className: string;
  children: ReactNode;
}

export function Layers({
  id,
  appear = true,
  marked = false,
  dir,
  onGone,
  className,
  children,
}: LayersProps) {
  const [ids, setIds] = useState<string[]>(() => (id === null ? [] : [id]));
  // What is there on the first render does not fade in; what follows does.
  const [first] = useState(id);
  const [changed, setChanged] = useState(false);
  if (!changed && id !== first) setChanged(true);
  if (id !== null && !ids.includes(id)) setIds([...ids, id]);

  const latest = useRef({ id, onGone });
  useLayoutEffect(() => {
    latest.current = { id, onGone };
  });
  // Also runs when React only remounts effects: the current one stays.
  const forget = useCallback((gone: string) => {
    if (gone === latest.current.id) return;
    setIds((list) => list.filter((entry) => entry !== gone));
    latest.current.onGone?.(gone);
  }, []);

  return ids.map((layer) => (
    <Presence key={layer} present={layer === id} appear={appear && changed}>
      <Layer
        id={layer}
        onGone={forget}
        data-layer={marked ? layer : undefined}
        dir={dir}
        className={className}
      >
        {children}
      </Layer>
    </Presence>
  ));
}
