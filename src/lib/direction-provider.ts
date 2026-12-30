'use client';

/**
 * For right to left. Wrap the app in this, besides `dir="rtl"` on `<html>`, so
 * that arrow keys and the placement of popups mirror too.
 *
 * It is Base UI's provider, so that it reaches the Base UI inside Lurt: a copy
 * that an app installs of its own may not.
 */
export {
  DirectionProvider,
  type DirectionProviderProps,
} from '@base-ui/react/direction-provider';
