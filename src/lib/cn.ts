import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import {
  blurKeys,
  containerKeys,
  durationKeys,
  easeKeys,
  radiusKeys,
  shadowKeys,
  spacingKeys,
  textKeys,
  zKeys,
} from './theme-keys';

// Without this, tailwind-merge reads `text-label-sm` as a text colour and drops
// it next to `text-on-accent`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [...textKeys],
      container: [...containerKeys],
      shadow: [...shadowKeys],
      blur: [...blurKeys],
      ease: [...easeKeys],
      radius: [...radiusKeys],
      spacing: [...spacingKeys],
    },
    classGroups: {
      duration: [{ duration: [...durationKeys] }],
      z: [{ z: [...zKeys] }],
    },
  },
});

/** Joins class names; a later Tailwind class wins over an earlier one it conflicts with. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
