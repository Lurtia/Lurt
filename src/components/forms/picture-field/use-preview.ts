'use client';

import { useEffect, useState } from 'react';

/** Long enough for the picture that took over to have faded in. */
const release = 1000;

/**
 * The address to show for a picture: the one given, or one made for a file that
 * was picked. A new picture takes over once it can be drawn, so that the old one
 * stays until then and no placeholder shows between the two. A removed one goes
 * at once.
 */
export function usePreview(value: File | string | null) {
  const [shown, setShown] = useState(() => (typeof value === 'string' && value) || undefined);
  if (!value && shown !== undefined) setShown(undefined);

  useEffect(() => {
    if (!value) return;
    const made = typeof value !== 'string';
    if (made && typeof URL.createObjectURL !== 'function') return;
    const url = made ? URL.createObjectURL(value) : value;
    let cancelled = false;
    // Also when it cannot be read: the avatar then shows its placeholder.
    const show = () => {
      if (!cancelled) setShown(url);
    };
    const image = new Image();
    image.src = url;
    if (image.decode) void image.decode().then(show, show);
    else show();
    return () => {
      cancelled = true;
      if (made) setTimeout(() => URL.revokeObjectURL(url), release);
    };
  }, [value]);

  return value ? shown : undefined;
}
