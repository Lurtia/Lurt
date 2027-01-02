import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Tag } from './tag';
import * as stories from './tag.stories';
import { TagGroup } from './tag-group';

const x = (name: string) => screen.getByRole('button', { name: `Remove ${name}` });

function List({ initial = ['One', 'Two', 'Three'] }: { initial?: string[] }) {
  const [items, setItems] = useState(initial);
  return (
    <>
      <button type="button" onClick={() => setItems(initial)}>
        Restore
      </button>
      <button type="button" onClick={() => setItems([])}>
        Clear all
      </button>
      <TagGroup aria-label="Numbers">
        {items.map((item) => (
          <Tag key={item} onOpenChange={() => setItems((all) => all.filter((i) => i !== item))}>
            {item}
          </Tag>
        ))}
      </TagGroup>
    </>
  );
}

const labels = () => screen.queryAllByRole('listitem').map((item) => item.textContent);

describe('Tag', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('names its X after the tag, in words that can be replaced', () => {
    render(
      <>
        <Tag removable>Design</Tag>
        <Tag removable removeLabel="Usuń">
          <strong>Sales</strong>
        </Tag>
      </>,
    );
    expect(x('Design')).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button', { name: 'Usuń Sales' })).toBeInTheDocument();
  });

  it('draws a dot in the text colour or its own, grey when disabled', () => {
    const { container, rerender } = render(<Tag dot>Design</Tag>);
    const dot = () => container.querySelector<HTMLElement>('[data-slot=label-dot]')!;
    expect(dot().style.backgroundColor).toBe('');

    rerender(<Tag dotColor="#d946ef">Design</Tag>);
    expect(dot()).toHaveStyle({ backgroundColor: '#d946ef' });
    expect(dot().parentElement).toHaveAttribute('aria-hidden', 'true');

    rerender(
      <Tag disabled dotColor="#d946ef">
        Design
      </Tag>,
    );
    expect(dot().style.backgroundColor).toBe('');
  });

  it('is a plain label with nothing to take it away', async () => {
    render(
      <>
        <Tag>Design</Tag>
        <Tag open>Sales</Tag>
        <Tag onOpenChange={() => {}} removable={false}>
          Support
        </Tag>
      </>,
    );
    expect(screen.getByText('Design')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('closes itself with `removable` and no handler', async () => {
    const user = userEvent.setup();
    render(<Tag removable>Design</Tag>);
    await user.click(x('Design'));
    expect(screen.queryByText('Design')).not.toBeInTheDocument();
  });

  it('closes itself from the keyboard and says so once', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <>
        <Tag onOpenChange={onOpenChange}>Design</Tag>
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(x('Design')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByText('Design')).not.toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('stays when it is controlled and the parent keeps it open', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Tag open onOpenChange={onOpenChange}>
        Design
      </Tag>,
    );
    await user.click(x('Design'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText('Design')).toBeInTheDocument();
  });

  it('follows `open`, and `defaultOpen` at first', () => {
    const { rerender } = render(<Tag open={false}>Design</Tag>);
    expect(screen.queryByText('Design')).not.toBeInTheDocument();
    rerender(<Tag open>Design</Tag>);
    expect(screen.getByText('Design')).toBeInTheDocument();
    render(<Tag defaultOpen={false}>Sales</Tag>);
    expect(screen.queryByText('Sales')).not.toBeInTheDocument();
  });

  it('turns the X off when disabled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Tag disabled onOpenChange={onOpenChange} data-testid="tag">
        Design
      </Tag>,
    );
    expect(x('Design')).toBeDisabled();
    await user.click(x('Design'));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('tag')).toHaveAttribute('aria-disabled', 'true');
    await expectNoA11yViolations();
  });

  it('forwards the ref and the other props to the tag', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLSpanElement>();
    const onClick = vi.fn();
    render(
      <Tag
        ref={ref}
        id="t"
        className="mt-1 h-10"
        style={{ order: 2 }}
        data-testid="tag"
        onClick={onClick}
      >
        Design
      </Tag>,
    );
    const tag = screen.getByTestId('tag');
    expect(ref.current).toBe(tag);
    expect(tag).toHaveAttribute('id', 't');
    expect(tag).toHaveClass('mt-1', 'h-10');
    expect(tag).not.toHaveClass('h-6');
    expect(tag.style.order).toBe('2');
    await user.click(tag);
    expect(onClick).toHaveBeenCalledOnce();
    // The tag stays: only its X removes it.
    expect(ref.current).toBeInTheDocument();
  });

  it('shows a decorative icon', () => {
    render(
      <Tag icon={<svg data-testid="icon" />} removable>
        Design
      </Tag>,
    );
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(x('Design')).toBeInTheDocument();
  });

  it('takes an empty label and 0', () => {
    render(
      <>
        <Tag removable>{''}</Tag>
        <Tag removable>{0}</Tag>
      </>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(x('0')).toBeInTheDocument();
  });
});

describe('TagGroup', () => {
  it('is a list of its tags', async () => {
    render(<List />);
    expect(screen.getByRole('list', { name: 'Numbers' })).toBeInTheDocument();
    expect(labels()).toEqual(['One', 'Two', 'Three']);
    await expectNoA11yViolations();
  });

  it('moves focus to the next tag, then the previous, then the group', async () => {
    const user = userEvent.setup();
    render(<List />);
    await user.click(x('Two'));
    await waitFor(() => expect(labels()).toEqual(['One', 'Three']));
    expect(x('Three')).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(labels()).toEqual(['One']));
    expect(x('One')).toHaveFocus();
    await user.keyboard(' ');
    await waitFor(() => expect(labels()).toEqual([]));
    expect(document.body).not.toHaveFocus();
  });

  it('brings removed tags back, and removes all at once', async () => {
    const user = userEvent.setup();
    render(<List />);
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => expect(labels()).toEqual([]));
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(labels()).toEqual(['One', 'Two', 'Three']);
    await user.click(x('One'));
    await waitFor(() => expect(labels()).toEqual(['Two', 'Three']));
  });

  it('takes away a tag that closes itself, and one closed by `open`', async () => {
    const user = userEvent.setup();
    function Both() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(!open)}>
            Toggle
          </button>
          <TagGroup aria-label="Both">
            <Tag key="own" removable>
              Own
            </Tag>
            <Tag key="held" open={open}>
              Held
            </Tag>
            <Tag key="never" defaultOpen={false}>
              Never
            </Tag>
          </TagGroup>
        </>
      );
    }
    render(<Both />);
    await waitFor(() => expect(labels()).toEqual(['Own', 'Held']));
    await user.click(x('Own'));
    await waitFor(() => expect(labels()).toEqual(['Held']));
    await user.click(screen.getByRole('button', { name: 'Toggle' }));
    await waitFor(() => expect(labels()).toEqual([]));
    await user.click(screen.getByRole('button', { name: 'Toggle' }));
    expect(labels()).toEqual(['Held']);
  });

  it('drops a tag that was closed before it was removed', async () => {
    const row = (open: boolean, both: boolean) => (
      <TagGroup aria-label="Numbers">
        <Tag key="a">A</Tag>
        {both ? (
          <Tag key="b" open={open}>
            B
          </Tag>
        ) : null}
      </TagGroup>
    );
    const { rerender, container } = render(row(true, true));
    rerender(row(false, true));
    await waitFor(() => expect(labels()).toEqual(['A']));
    rerender(row(false, false));
    await waitFor(() => expect(container.querySelectorAll('[data-tag-item]')).toHaveLength(1));
    rerender(row(true, true));
    expect(labels()).toEqual(['A', 'B']);
  });

  it('works in Strict Mode', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <List />
      </StrictMode>,
    );
    await user.click(x('One'));
    await waitFor(() => expect(labels()).toEqual(['Two', 'Three']));
    expect(x('Two')).toHaveFocus();
  });

  it('takes another role, and then has no list items', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <TagGroup ref={ref} role="group" aria-label="Filters" className="gap-4">
        <Tag key="a">A</Tag>
      </TagGroup>,
    );
    const group = screen.getByRole('group', { name: 'Filters' });
    expect(ref.current).toBe(group);
    expect(group).toHaveClass('gap-4');
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('takes no items, and hundreds', () => {
    const { rerender } = render(<TagGroup aria-label="Many">{null}</TagGroup>);
    expect(labels()).toEqual([]);
    rerender(
      <TagGroup aria-label="Many">
        {Array.from({ length: 300 }, (_, index) => (
          <Tag key={index}>{index}</Tag>
        ))}
      </TagGroup>,
    );
    expect(labels()).toHaveLength(300);
  });
});

describe('TagGroup in a shadow root', () => {
  it('moves focus to the next tag when the focused one is removed', async () => {
    const view = renderInShadow(<List />);
    const remove = (name: string) => view.getByRole('button', { name: `Remove ${name}` });
    remove('Two').focus();
    await userEvent.click(remove('Two'));
    await waitFor(() => expect(hasFocus(remove('Three'))).toBe(true));
  });
});
