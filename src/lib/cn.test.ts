import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('keeps a text style next to a text colour', () => {
    expect(cn('text-label-sm', 'text-on-accent')).toBe('text-label-sm text-on-accent');
    expect(cn('text-body-md-medium', 'text-text-muted')).toBe(
      'text-body-md-medium text-text-muted',
    );
  });

  it.each([
    ['text-label-sm', 'text-heading-h1'],
    ['shadow-elevation-1', 'shadow-focus-accent'],
    ['shadow-float-label', 'shadow-none'],
    ['duration-fast', 'duration-slow'],
    ['ease-enter', 'ease-exit'],
    ['z-modal', 'z-toast'],
    ['blur-1', 'blur-6'],
    ['rounded-xl', 'rounded-full'],
    ['max-w-page-xs', 'max-w-none'],
    ['max-w-md', 'max-w-page-lg'],
  ])('lets the later of %s and %s win', (first, second) => {
    expect(cn(first, second)).toBe(second);
  });
});
