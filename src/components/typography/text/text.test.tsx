// A text is not interactive and holds no state, so keyboard, focus, controlled
// values, disabled and forms do not apply to it. `tone="disabled"` is a colour.
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Text, type TextSize, type TextTone, type TextWeight } from './text';
import * as stories from './text.stories';
import { textVariants } from './text-variants';

const sizes: TextSize[] = ['xl', 'lg', 'md', 'sm', 'xs', '2xs'];
const weights: TextWeight[] = ['regular', 'medium', 'semibold'];
const tones: [TextTone, string][] = [
  ['default', 'text-text'],
  ['muted', 'text-text-muted'],
  ['subtle', 'text-text-subtle'],
  ['accent', 'text-accent'],
  ['success', 'text-success'],
  ['warning', 'text-warning'],
  ['danger', 'text-danger'],
  ['disabled', 'text-disabled-text'],
];

describe('Text', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a paragraph, XL, regular and in the default tone', () => {
    render(<Text>Few borders</Text>);
    const text = screen.getByText('Few borders');
    expect(text.tagName).toBe('P');
    expect(text).toHaveClass('text-body-xl', 'text-text');
  });

  it.each(sizes.flatMap((size) => weights.map((weight) => [size, weight] as const)))(
    'has one text style for %s %s',
    (size, weight) => {
      const name = `text-body-${size}${weight === 'regular' ? '' : `-${weight}`}`;
      const styles = textVariants({ size, weight })
        .split(' ')
        .filter((part) => part.startsWith('text-body-'));
      expect(styles).toEqual([name]);
    },
  );

  it.each(tones)('paints the %s tone', (tone, name) => {
    render(<Text tone={tone}>Saved</Text>);
    expect(screen.getByText('Saved')).toHaveClass(name);
  });

  it('keeps disabled text grey in forced colours', () => {
    render(<Text tone="disabled">Saved</Text>);
    expect(screen.getByText('Saved')).toHaveClass('forced-colors:text-[GrayText]');
  });

  it('can be another element', () => {
    render(<Text render={<span />}>inline</Text>);
    expect(screen.getByText('inline').tagName).toBe('SPAN');
  });

  it('forwards its ref, attributes and handlers', () => {
    const ref = createRef<HTMLParagraphElement>();
    const onClick = vi.fn();
    render(
      <StrictMode>
        <Text
          ref={ref}
          id="note"
          data-testid="note"
          role="status"
          aria-label="Note"
          style={{ maxWidth: 200 }}
          onClick={onClick}
        >
          Saved
        </Text>
      </StrictMode>,
    );
    const text = screen.getByTestId('note');
    expect(ref.current).toBe(text);
    expect(screen.getByRole('status', { name: 'Note' })).toBe(text);
    expect(text).toHaveAttribute('id', 'note');
    expect(text).toHaveStyle({ maxWidth: '200px' });
    fireEvent.click(text);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('lets a class of the caller replace its style and colour', () => {
    render(<Text className="text-overline-md text-accent">Guide</Text>);
    const text = screen.getByText('Guide');
    expect(text).toHaveClass('text-overline-md', 'text-accent');
    expect(text).not.toHaveClass('text-body-xl', 'text-text');
  });

  it('stays in the page as an empty live region', () => {
    render(<Text role="status">{''}</Text>);
    expect(screen.getByRole('status')).not.toHaveClass('empty:hidden');
  });

  it('can style an element of the caller', () => {
    expect(textVariants()).toContain('text-body-xl');
    expect(textVariants({ size: 'sm', tone: 'muted' })).toContain('text-text-muted');
  });
});
