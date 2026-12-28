'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * The locale to write in: `locale` where it is given, or else `undefined`, which
 * `Intl` takes for the visitor's. A server does not know that one, so it and the
 * hydration write `en-US`, as Base UI does, and the visitor's follows.
 */
export function useLocale<Locale>(locale: Locale | undefined): Locale | 'en-US' | undefined {
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return locale ?? (hydrated ? undefined : 'en-US');
}
