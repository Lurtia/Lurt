import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { KeyboardKey } from './keyboard-key';

describe('KeyboardKey', () => {
  it('is a kbd element, small by default', () => {
    render(<KeyboardKey>K</KeyboardKey>);
    const key = screen.getByText('K');
    expect(key.tagName).toBe('KBD');
    expect(key).toHaveClass('h-5', 'text-label-2xs', 'bg-key', 'shadow-elevation-1');
  });

  it('has a medium size', () => {
    render(<KeyboardKey size="md">Esc</KeyboardKey>);
    expect(screen.getByText('Esc')).toHaveClass('h-7', 'text-label-sm');
  });

  it('looks pressed', () => {
    render(<KeyboardKey pressed>K</KeyboardKey>);
    const key = screen.getByText('K');
    expect(key).toHaveAttribute('data-pressed');
    expect(key).toHaveClass('bg-key-pressed', 'text-text', 'motion-state');
    expect(key).not.toHaveClass('shadow-elevation-1');
  });
});
