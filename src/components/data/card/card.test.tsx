import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent, ModalTrigger } from '../../overlays/modal';
import { Card, CardActions, CardDescription, CardTitle } from './card';
import * as stories from './card.stories';
import { cardVariants } from './card-variants';

// Not covered here, on purpose: controlled and uncontrolled state (a card holds
// none), form submission beyond the button's type (not a form control), status
// messages and focus placement (nothing opens, loads or is removed).

describe('Card', () => {
  // jsdom has no CSS, so the empty title of MissingParts is not hidden there.
  // `pnpm test:a11y` checks that story in the browser.
  it('has accessible stories', () => expectStoriesAccessible(stories, { skip: ['MissingParts'] }));

  it('has a title, a description and actions', () => {
    render(
      <Card>
        <CardTitle>Storage</CardTitle>
        <CardDescription>6.2 GB used.</CardDescription>
        <CardActions>
          <button type="button">Open</button>
        </CardActions>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Storage' })).toBeInTheDocument();
    expect(screen.getByText('6.2 GB used.')).toHaveClass('text-text-muted');
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
  });

  it.each([
    [undefined, 'shadow-elevation-1'],
    ['soft', 'shadow-soft-3'],
    ['outlined', 'border-line'],
    ['flat', 'bg-surface-hover'],
  ] as const)('styles the %s variant', (variant, expected) => {
    render(
      <Card {...(variant ? { variant } : {})} data-testid="card">
        x
      </Card>,
    );
    expect(screen.getByTestId('card')).toHaveClass(expected, 'motion-state', 'rounded-xl');
  });

  it('is a plain surface by default: no control and no hover', () => {
    render(<Card data-testid="card">x</Card>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByTestId('card').tagName).toBe('DIV');
    expect(screen.getByTestId('card').className).not.toMatch(/hover:|active:|cursor-pointer/);
  });

  it.each([
    ['elevated', 'not-disabled:hover:shadow-elevation-4'],
    ['soft', 'not-disabled:hover:shadow-soft-5'],
    ['outlined', 'not-disabled:hover:border-line-input'],
    ['flat', 'not-disabled:hover:bg-surface-pressed'],
  ] as const)('gives an interactive %s card a hover', (variant, expected) => {
    render(
      <Card interactive variant={variant}>
        x
      </Card>,
    );
    expect(screen.getByRole('button')).toHaveClass(expected, 'cursor-pointer');
  });

  it('is a button when interactive, pressed by pointer and keyboard', async () => {
    const onClick = vi.fn();
    render(
      <Card interactive onClick={onClick}>
        <CardTitle>Storage</CardTitle>
        <CardDescription>6.2 GB used.</CardDescription>
      </Card>,
    );
    const card = screen.getByRole('button', { name: /Storage/ });
    expect(card).toHaveAttribute('type', 'button');
    // Only phrasing content inside a button.
    expect(card.querySelector('h3, p, div')).not.toBeInTheDocument();

    await userEvent.tab();
    expect(card).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('cannot be pressed while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Card interactive disabled onClick={onClick}>
        x
      </Card>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('can be a link that takes focus', async () => {
    render(
      <Card interactive render={<a href="/docs" />}>
        <CardTitle>Documentation</CardTitle>
      </Card>,
    );
    await userEvent.tab();
    const link = screen.getByRole('link', { name: 'Documentation' });
    expect(link).toHaveFocus();
    expect(link).not.toHaveAttribute('type');
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });

  it('lets the title be another heading level', () => {
    render(<CardTitle render={<h2 />}>Plan</CardTitle>);
    expect(screen.getByRole('heading', { level: 2, name: 'Plan' })).toBeInTheDocument();
  });

  it('has no role of its own while plain', async () => {
    render(
      <Card data-testid="card">
        <CardTitle>Storage</CardTitle>
      </Card>,
    );
    const card = screen.getByTestId('card');
    expect(card).not.toHaveAttribute('role');
    expect(card).not.toHaveAttribute('tabindex');
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('is one Tab stop each, in reading order', async () => {
    render(
      <>
        <Card interactive>First</Card>
        <Card interactive disabled>
          Skipped
        </Card>
        <Card interactive render={<a href="/second" />}>
          Second
        </Card>
        <Card>
          <CardActions>
            <button type="button">Third</button>
          </CardActions>
        </Card>
      </>,
    );
    for (const name of ['First', 'Second', 'Third']) {
      await userEvent.tab();
      expect(document.activeElement).toHaveTextContent(name);
    }
  });

  it('takes a name of the caller', () => {
    render(
      <Card interactive aria-label="Open storage" aria-describedby="more">
        6.2 GB
      </Card>,
    );
    expect(screen.getByRole('button', { name: 'Open storage' })).toHaveAttribute(
      'aria-describedby',
      'more',
    );
  });

  it('hands refs and props to the elements', () => {
    const refs = [createRef<HTMLDivElement>(), createRef<HTMLHeadingElement>()] as const;
    const description = createRef<HTMLParagraphElement>();
    const actions = createRef<HTMLDivElement>();
    const onPointerDown = vi.fn();
    render(
      <Card
        ref={refs[0]}
        id="storage"
        data-testid="card"
        aria-label="Storage"
        style={{ width: 300 }}
        className="p-8"
        onPointerDown={onPointerDown}
      >
        <CardTitle ref={refs[1]} id="title" className="text-heading-h3">
          Storage
        </CardTitle>
        <CardDescription ref={description} data-testid="text" className="text-text">
          Used.
        </CardDescription>
        <CardActions ref={actions} data-testid="actions" className="justify-end">
          <button type="button">Open</button>
        </CardActions>
      </Card>,
    );
    const card = screen.getByTestId('card');
    expect(refs[0].current).toBe(card);
    expect(card).toHaveAttribute('id', 'storage');
    expect(card).toHaveStyle({ width: '300px' });
    // The caller's class wins over the one it conflicts with.
    expect(card).toHaveClass('p-8');
    expect(card).not.toHaveClass('p-5');
    expect(refs[1].current).toHaveClass('text-heading-h3');
    expect(refs[1].current).not.toHaveClass('text-heading-h5');
    expect(description.current).toBe(screen.getByTestId('text'));
    expect(description.current).not.toHaveClass('text-text-muted');
    expect(actions.current).toHaveClass('justify-end');
    screen.getByRole('button').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(onPointerDown).toHaveBeenCalledOnce();
  });

  it('keeps the handlers and classes of a rendered element', async () => {
    const own = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    const given = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <Card
        interactive
        ref={ref}
        onClick={given}
        render={<a href="/docs" className="m-2" onClick={own} />}
      >
        Docs
      </Card>,
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    await userEvent.click(link);
    expect(own).toHaveBeenCalledOnce();
    expect(given).toHaveBeenCalledOnce();
    expect(link).toHaveClass('m-2', 'rounded-xl');
    expect(ref.current).toBe(link);
  });

  it('does not submit a form unless asked to', async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Card interactive>Plain</Card>
        <Card interactive render={<button type="submit" />}>
          Send
        </Card>
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Plain' }));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('is a span inside a rendered button too', () => {
    render(
      <Card interactive render={<button type="button" />}>
        <CardTitle>Storage</CardTitle>
        <CardDescription>Used.</CardDescription>
      </Card>,
    );
    const card = screen.getByRole('button');
    expect(card.querySelector('h3, p')).not.toBeInTheDocument();
    expect(card).toHaveClass('w-full');
  });

  it('opens a dialog as its trigger, still a button card', async () => {
    render(
      <Modal>
        <ModalTrigger render={<Card interactive />}>
          <CardTitle>Storage</CardTitle>
        </ModalTrigger>
        <ModalContent title="Details">6.2 GB used.</ModalContent>
      </Modal>,
    );
    const card = screen.getByRole('button', { name: 'Storage' });
    expect(card).toHaveAttribute('type', 'button');
    expect(card).toHaveClass('w-full');
    expect(card.querySelector('h3')).not.toBeInTheDocument();
    await userEvent.click(card);
    expect(await screen.findByRole('dialog', { name: 'Details' })).toBeInTheDocument();
  });

  it('gives a plain card inside a plain card its own heading', () => {
    render(
      <Card>
        <Card>
          <CardTitle>Inner</CardTitle>
        </Card>
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'Inner' })).toBeInTheDocument();
  });

  it('hides parts that are empty', () => {
    render(
      <Card>
        <CardTitle data-testid="title" />
        <CardDescription data-testid="text">{''}</CardDescription>
        <CardActions data-testid="actions">{false}</CardActions>
      </Card>,
    );
    for (const id of ['title', 'text', 'actions']) {
      expect(screen.getByTestId(id)).toBeEmptyDOMElement();
      expect(screen.getByTestId(id)).toHaveClass('empty:hidden');
    }
  });

  it('counts two presses as two, also under Strict Mode', async () => {
    const onClick = vi.fn();
    const { unmount } = render(
      <StrictMode>
        <Card interactive onClick={onClick}>
          x
        </Card>
      </StrictMode>,
    );
    await userEvent.dblClick(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(2);
    act(() => unmount());
  });

  it('can be styled without the component', () => {
    expect(cardVariants()).toContain('shadow-elevation-1');
    expect(cardVariants({ variant: 'flat', interactive: true })).toContain('cursor-pointer');
  });
});
