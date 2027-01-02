// A divider is not interactive: keyboard, focus, controlled state, disabled and
// forms do not apply to it.
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Divider, type DividerVariant } from './divider';
import * as stories from './divider.stories';

const variants = ['full', 'inset', 'label'] as const satisfies readonly DividerVariant[];
const looks = [...variants, 'vertical'] as const;
/** The props that draw a look: the vertical line is an orientation, not a variant. */
const propsOf = (look: (typeof looks)[number]) =>
  look === 'vertical' ? { orientation: look } : { variant: look };

afterEach(() => vi.restoreAllMocks());

describe('Divider', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a horizontal separator that takes no focus', () => {
    render(<Divider />);
    const separator = screen.getByRole('separator');
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
    expect(separator).not.toHaveAttribute('tabindex');
  });

  it('insets its line', () => {
    render(<Divider variant="inset" />);
    expect(screen.getByRole('separator')).toHaveClass('px-4', 'before:bg-divider');
  });

  it('can be vertical', () => {
    render(<Divider orientation="vertical" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByRole('separator')).toHaveClass('w-px', 'h-10', 'bg-divider');
  });

  it('keeps its label readable between two hidden lines', () => {
    const { container } = render(<Divider>or continue with</Divider>);
    expect(screen.getByText('or continue with')).toHaveClass('text-label-xs', 'text-text-muted');
    expect(container.querySelectorAll('[aria-hidden]')).toHaveLength(2);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('stays the same element while a label arrives, changes and leaves', async () => {
    const ref = createRef<HTMLDivElement>();
    const tree = (label: string) => (
      <StrictMode>
        <Divider ref={ref}>{label}</Divider>
      </StrictMode>
    );
    const { rerender } = render(tree(''));
    const element = screen.getByRole('separator');

    for (const label of ['or', 'and', '', 'or']) {
      rerender(tree(label));
      expect(ref.current).toBe(element);
      if (label) {
        expect(screen.getByText(label)).toBeInTheDocument();
        expect(element).not.toHaveAttribute('role');
        expect(element).not.toHaveAttribute('aria-orientation');
      } else {
        expect(element).toHaveAttribute('role', 'separator');
        expect(element).toHaveAttribute('aria-orientation', 'horizontal');
      }
      await expectNoA11yViolations();
    }
    // The words that were replaced are gone.
    expect(screen.queryByText('and')).not.toBeInTheDocument();
  });

  it('keeps a role it is given, with and without a label', () => {
    const { rerender } = render(<Divider role="presentation" data-testid="rule" />);
    expect(screen.getByTestId('rule')).toHaveAttribute('role', 'presentation');
    rerender(
      <Divider role="presentation" data-testid="rule">
        or
      </Divider>,
    );
    expect(screen.getByTestId('rule')).toHaveAttribute('role', 'presentation');
  });

  it('keeps words put together from several parts in one piece', () => {
    const count = 3;
    render(<Divider>{count} new</Divider>);
    expect(screen.getByText('3 new')).toBeInTheDocument();
  });

  it('takes 0 as a label', () => {
    render(<Divider>{0}</Divider>);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it.each([undefined, null, false, '', [false, null, '']])(
    'draws a full line for the empty label %j',
    async (label) => {
      render(<Divider variant="label">{label}</Divider>);
      expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
      expect(screen.getByRole('separator')).toBeEmptyDOMElement();
      await expectNoA11yViolations();
    },
  );

  it.each(['full', 'inset', 'vertical'] as const)('shows no words when %s', (look) => {
    render(<Divider {...propsOf(look)}>Hidden</Divider>);
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
  });

  describe.each(looks)('%s', (variant) => {
    const label = variant === 'label' ? 'or' : null;

    it('forwards the ref, attributes, class, style and handlers', () => {
      const ref = createRef<HTMLDivElement>();
      const onClick = vi.fn();
      render(
        <Divider
          {...propsOf(variant)}
          ref={ref}
          id="rule"
          data-testid="rule"
          aria-describedby="note"
          className="my-4 w-20"
          style={{ opacity: 0.5 }}
          onClick={onClick}
        >
          {label}
        </Divider>,
      );
      const element = screen.getByTestId('rule');
      expect(ref.current).toBe(element);
      expect(element).toHaveAttribute('id', 'rule');
      expect(element).toHaveAttribute('aria-describedby', 'note');
      expect(element).toHaveClass('my-4', 'w-20');
      expect(element).not.toHaveClass('w-full', 'w-px');
      expect(element).toHaveStyle({ opacity: '0.5' });
      fireEvent.click(element);
      expect(onClick).toHaveBeenCalledOnce();
    });

    it('takes a style function and a render element or function', () => {
      const ref = createRef<HTMLDivElement>();
      const onClick = vi.fn();
      const elementClick = vi.fn();
      const { rerender } = render(
        <Divider
          {...propsOf(variant)}
          ref={ref}
          data-testid="rule"
          className="my-4"
          style={(state) => ({ order: state.orientation === 'vertical' ? 1 : 2 })}
          render={<section className="own" onClick={elementClick} />}
          onClick={onClick}
        >
          {label}
        </Divider>,
      );
      const element = screen.getByTestId('rule');
      expect(element.tagName).toBe('SECTION');
      expect(ref.current).toBe(element);
      expect(element).toHaveClass('own', 'my-4');
      expect(element).toHaveStyle({ order: variant === 'vertical' ? '1' : '2' });
      fireEvent.click(element);
      expect(onClick).toHaveBeenCalledOnce();
      expect(elementClick).toHaveBeenCalledOnce();

      rerender(
        <Divider
          {...propsOf(variant)}
          render={(props) => <article {...props} data-testid="rule" />}
        >
          {label}
        </Divider>,
      );
      expect(screen.getByTestId('rule').tagName).toBe('ARTICLE');
    });
  });

  it.each(['full', 'inset', 'vertical'] as const)('can be an <hr> when %s', (look) => {
    const error = vi.spyOn(console, 'error');
    render(<Divider {...propsOf(look)} render={<hr />} />);
    expect(screen.getByRole('separator').tagName).toBe('HR');
    expect(error).not.toHaveBeenCalled();
  });

  it('hydrates the server markup in Strict Mode', async () => {
    const tree = (
      <StrictMode>
        {variants.map((variant) => (
          <Divider key={variant} variant={variant}>
            or
          </Divider>
        ))}
      </StrictMode>
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(tree);
    const served = container.firstElementChild;
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, 'error');
    const root = hydrateRoot(container, tree, { onRecoverableError });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container.firstElementChild).toBe(served);
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    root.unmount();
    container.remove();
  });
});
