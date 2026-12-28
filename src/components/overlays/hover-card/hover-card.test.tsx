import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  type HoverCardContentProps,
  type HoverCardProps,
} from './hover-card';
import { HoverCardLinkPreview, HoverCardProfile, HoverCardProject } from './hover-card-layouts';
import * as stories from './hover-card.stories';

function Example({
  content,
  ...props
}: HoverCardProps & { content?: Partial<HoverCardContentProps> }) {
  return (
    <HoverCard {...props}>
      <HoverCardTrigger href="#anna" delay={0} closeDelay={0}>
        Anna Kowalska
      </HoverCardTrigger>
      <HoverCardContent data-testid="card" {...content}>
        <HoverCardProfile name="Anna" handle="@anna" action={<button type="button">Follow</button>} />
      </HoverCardContent>
    </HoverCard>
  );
}

const link = () => screen.getByRole('link', { name: 'Anna Kowalska' });
const card = () => screen.queryByTestId('card');
const shown = () => waitFor(() => expect(card()).toBeInTheDocument());
const gone = () => waitFor(() => expect(card()).not.toBeInTheDocument());

describe('HoverCard', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a plain link until the pointer rests on it, and closes as it leaves', async () => {
    render(<Example />);
    expect(link()).toHaveAttribute('href', '#anna');
    expect(card()).not.toBeInTheDocument();
    await userEvent.hover(link());
    await shown();
    expect(card()).toHaveClass('motion-pop', 'shadow-soft-5', 'w-75');
    await expectNoA11yViolations();
    await userEvent.unhover(link());
    await gone();
  });

  it('opens on keyboard focus, closes on Escape and keeps focus on the link', async () => {
    render(<Example />);
    await userEvent.tab();
    expect(link()).toHaveFocus();
    await shown();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(link()).toHaveFocus();
  });

  it('gives focus back to the link when it closes around it', async () => {
    render(<Example />);
    await userEvent.hover(link());
    await shown();
    act(() => screen.getByRole('button', { name: 'Follow' }).focus());
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(link()).toHaveFocus();
  });

  it('is uncontrolled with defaultOpen, and reports what it is asked to do', async () => {
    const onOpenChange = vi.fn();
    render(<Example defaultOpen onOpenChange={onOpenChange} />);
    await shown();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('stays where a controlling parent keeps it', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open={false} onOpenChange={onOpenChange} />);
    await userEvent.hover(link());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
    expect(card()).not.toBeInTheDocument();
    rerender(<Example open onOpenChange={onOpenChange} />);
    await shown();
    await userEvent.keyboard('{Escape}');
    expect(card()).toBeInTheDocument();
    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await gone();
  });

  it('shows skeletons while loading, and says so', async () => {
    const { rerender } = render(<Example defaultOpen content={{ loading: true }} />);
    await shown();
    expect(card()).toHaveAttribute('aria-busy', 'true');
    expect(card()).toHaveTextContent('Loading');
    expect(card()!.querySelectorAll('[data-shape]')).toHaveLength(6);
    expect(screen.queryByText('@anna')).not.toBeInTheDocument();
    await expectNoA11yViolations();

    rerender(<Example defaultOpen content={{ loading: false }} />);
    expect(card()).not.toHaveAttribute('aria-busy');
    expect(card()!.querySelectorAll('[data-shape]')).toHaveLength(0);
    expect(screen.getByText('@anna')).toBeInTheDocument();
  });

  it('takes the words a screen reader finds while loading', async () => {
    render(<Example defaultOpen content={{ loading: true, loadingLabel: 'Wczytywanie' }} />);
    await shown();
    expect(card()).toHaveTextContent('Wczytywanie');
  });

  it('forwards refs, classes, styles, attributes and handlers', async () => {
    const onClick = vi.fn();
    const cardRef = createRef<HTMLDivElement>();
    const linkRef = createRef<HTMLAnchorElement>();
    render(
      <HoverCard defaultOpen>
        <HoverCardTrigger ref={linkRef} href="#x" className="mine" data-own="1">
          Link
        </HoverCardTrigger>
        <HoverCardContent
          ref={cardRef}
          data-testid="card"
          id="preview"
          className="w-90"
          style={{ color: 'red' }}
          onClick={onClick}
        >
          Body
        </HoverCardContent>
      </HoverCard>,
    );
    await shown();
    expect(linkRef.current).toBe(screen.getByRole('link'));
    expect(linkRef.current).toHaveClass('mine');
    expect(linkRef.current).toHaveAttribute('data-own', '1');
    expect(cardRef.current).toBe(card());
    expect(card()).toHaveAttribute('id', 'preview');
    expect(card()).toHaveClass('w-90');
    expect(card()).not.toHaveClass('w-75');
    expect(card()!.style.color).toBe('red');
    fireEvent.click(card()!);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows what the link that opened it brings, and unmounts cleanly in Strict Mode', async () => {
    const { unmount } = render(
      <StrictMode>
        <HoverCard>
          {({ payload }) => (
            <>
              {['Anna', 'Jan'].map((name) => (
                <HoverCardTrigger key={name} href="#x" delay={0} closeDelay={0} payload={name}>
                  {name}
                </HoverCardTrigger>
              ))}
              <HoverCardContent data-testid="card">{String(payload)}</HoverCardContent>
            </>
          )}
        </HoverCard>
      </StrictMode>,
    );
    await userEvent.hover(screen.getByRole('link', { name: 'Jan' }));
    await waitFor(() => expect(card()).toHaveTextContent('Jan'));
    unmount();
    expect(card()).not.toBeInTheDocument();
  });
});

describe('HoverCard layouts', () => {
  it('lays out a profile, its counts as a list', () => {
    render(
      <HoverCardProfile
        name="Anna Kowalska"
        handle="@anna"
        bio="Designs."
        stats={[
          { value: '128', label: 'following' },
          { value: 0, label: 'followers' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['128 following', '0 followers']);
  });

  it('leaves out what is empty', () => {
    const { container } = render(
      <HoverCardProfile name="Anna" handle="" bio={false} stats={[]} data-testid="profile" />,
    );
    expect(container).toHaveTextContent(/^Anna$/);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('names the progress of a project by its label and clamps it', () => {
    const { rerender } = render(<HoverCardProject title="Website" progress={75} />);
    const bar = screen.getByRole('progressbar', { name: 'Progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '75');
    expect(bar).toHaveTextContent('75%');
    rerender(<HoverCardProject title="Website" progress={140} progressLabel="Done" />);
    expect(screen.getByRole('progressbar', { name: 'Done' })).toHaveTextContent('100%');
    rerender(<HoverCardProject title="Website" />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('draws the cover and the domain only when given', () => {
    const { container, rerender } = render(<HoverCardLinkPreview title="Docs" />);
    expect(container.querySelector('svg, img')).toBeNull();
    rerender(<HoverCardLinkPreview title="Docs" cover={<img alt="" />} domain="lurt.dev" />);
    expect(container.querySelector('[data-slot=hover-card-cover] img')).not.toBeNull();
    expect(screen.getByText('lurt.dev')).toBeInTheDocument();
  });
});
