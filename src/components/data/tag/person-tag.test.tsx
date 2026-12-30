import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { PersonTag } from './person-tag';
import * as stories from './person-tag.stories';

describe('PersonTag', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('shows the name, and initials that are not read', () => {
    render(<PersonTag name="Anna Maria Kowalska" data-testid="tag" removable />);
    expect(screen.getByRole('button', { name: 'Remove Anna Maria Kowalska' })).toBeVisible();
    expect(screen.getByText('AK').closest('[aria-hidden]')).not.toBeNull();
  });

  it.each([
    ['Cher', 'C'],
    ['  marek   nowak  ', 'MN'],
    ['😀 Smile', '😀S'],
  ])('takes the initials of %j from its ends', (name, initials) => {
    render(<PersonTag name={name} />);
    expect(screen.getByText(initials)).toBeInTheDocument();
  });

  it('takes its own initials, also without a name', () => {
    render(<PersonTag name="" initials="?" />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('removes like a tag, and forwards the ref', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLSpanElement>();
    const onOpenChange = vi.fn();
    render(<PersonTag ref={ref} name="Marek Nowak" onOpenChange={onOpenChange} />);
    expect(ref.current).toHaveTextContent('Marek Nowak');
    await user.click(screen.getByRole('button', { name: 'Remove Marek Nowak' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText('Marek Nowak')).not.toBeInTheDocument();
  });
});
