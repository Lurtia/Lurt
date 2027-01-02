import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Presence } from '../../../lib/presence';
import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { EmptyState, type EmptyStateProps } from './empty-state';
import * as stories from './empty-state.stories';

const icon = (container: HTMLElement) =>
  container
    .querySelector('svg')
    ?.getAttribute('class')
    ?.match(/lucide-([a-z-]+)/)?.[1];

describe('EmptyState', () => {
  it('shows its title and description', () => {
    render(<EmptyState title="No projects yet" description="Create your first project." />);
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first project.')).toBeInTheDocument();
  });

  it.each([
    ['no-data', 'folder'],
    ['no-results', 'search'],
    ['error', 'triangle-exclamation-point'],
  ] as const)('has the icon of type %s', (type, name) => {
    const { container } = render(<EmptyState variant={type} title="Title" />);
    expect(icon(container)).toBe(name);
  });

  it('takes its own icon', () => {
    render(<EmptyState title="Title" icon={<span data-testid="mine" />} />);
    expect(screen.getByTestId('mine')).toBeInTheDocument();
  });

  it.each([
    ['no-data', 'bg-row'],
    ['no-results', 'bg-row'],
    ['error', 'bg-danger-soft'],
  ] as const)('tones the icon of type %s by default', (type, className) => {
    const { container } = render(<EmptyState variant={type} title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveClass(className);
  });

  it('takes a tone apart from the type', () => {
    const { container } = render(<EmptyState variant="error" tone="success" title="Title" />);
    const circle = container.querySelector('[aria-hidden="true"]');
    expect(circle).toHaveClass('bg-success-soft', 'text-success');
    expect(circle).not.toHaveClass('bg-danger-soft');
  });

  it('takes any colour for the icon', () => {
    const { container } = render(<EmptyState iconColor="rgb(122, 79, 208)" title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveStyle({
      color: 'rgb(122, 79, 208)',
    });
  });

  it('can leave the icon out', () => {
    const { container } = render(<EmptyState icon={null} title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('puts its own content between the description and the action', () => {
    render(
      <EmptyState title="Title" description="Description" action={<button>Act</button>}>
        <ul aria-label="Steps">
          <li>One</li>
        </ul>
      </EmptyState>,
    );
    const list = screen.getByRole('list', { name: 'Steps' });
    const following = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(screen.getByText('Description').compareDocumentPosition(list) & following).toBeTruthy();
    expect(list.compareDocumentPosition(screen.getByRole('button')) & following).toBeTruthy();
  });

  it('can be nothing but its own content', () => {
    render(
      <EmptyState data-testid="empty" icon={null}>
        <p>All of it is mine</p>
      </EmptyState>,
    );
    expect(screen.getByTestId('empty')).toHaveTextContent(/^All of it is mine$/);
  });

  it('keeps its own content working when it renders again', async () => {
    const view = (title: string) => (
      <EmptyState title={title}>
        <input aria-label="Name" />
      </EmptyState>
    );
    const { rerender } = render(view('One'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Lurt');
    rerender(view('Two'));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Lurt');
  });

  it('cross-fades its own states by swapKey', async () => {
    const { rerender } = render(<EmptyState swapKey="invite" title="Invite your team" />);
    rerender(<EmptyState swapKey="sent" title="Invites sent" />);
    expect(screen.getByText('Invites sent')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Invite your team')).not.toBeInTheDocument());
  });

  it('runs its action', async () => {
    const onClick = vi.fn();
    render(<EmptyState title="Title" action={<button onClick={onClick}>Try again</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('sizes default and compact', () => {
    const { rerender } = render(<EmptyState data-testid="empty" title="Title" />);
    expect(screen.getByTestId('empty')).toHaveClass('p-8');
    expect(screen.getByRole('heading', { name: 'Title' })).toHaveClass('text-heading-h4');
    rerender(<EmptyState data-testid="empty" density="compact" title="Title" />);
    expect(screen.getByTestId('empty')).toHaveClass('p-5');
    expect(screen.getByRole('heading', { name: 'Title' })).toHaveClass('text-body-md-semibold');
  });

  it('leaves only the new content after a change of type', async () => {
    const { rerender } = render(<EmptyState variant="no-data" title="No projects yet" />);
    rerender(<EmptyState variant="error" title="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('No projects yet')).not.toBeInTheDocument());
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('makes its title a heading, of level 3 unless told otherwise', () => {
    const { rerender } = render(<EmptyState title="Nothing here" />);
    expect(screen.getByRole('heading', { level: 3, name: 'Nothing here' })).toBeInTheDocument();
    rerender(<EmptyState title="Nothing here" headingLevel={2} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('hides its icon from assistive technology', () => {
    const { container } = render(<EmptyState title="Title" />);
    expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it.each([
    ['nothing', undefined],
    ['an empty string', ''],
    ['false', false],
    ['an empty list', []],
  ])('leaves no room for a part that is %s', (_, value) => {
    render(
      <EmptyState data-testid="empty" icon={null} title={value} description={value} action={value}>
        {value}
      </EmptyState>,
    );
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByTestId('empty').querySelectorAll('.motion-reflow')).toHaveLength(0);
  });

  it('shows a zero', () => {
    render(<EmptyState title={0}>{0}</EmptyState>);
    expect(screen.getByRole('heading', { name: '0' })).toBeInTheDocument();
    expect(screen.getAllByText('0')).toHaveLength(2);
  });

  it('takes a list of hundreds as its own content', () => {
    render(
      <EmptyState title="Title">
        <ul>
          {Array.from({ length: 300 }, (_, index) => (
            <li key={index}>{index}</li>
          ))}
        </ul>
      </EmptyState>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(300);
  });

  it('adds and removes parts', async () => {
    const view = (props: EmptyStateProps) => <EmptyState title="Title" {...props} />;
    const { rerender } = render(view({}));
    rerender(view({ description: 'Description', action: <button>Act</button> }));
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Act' })).toBeInTheDocument();
    rerender(view({ icon: null }));
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
    expect(screen.queryByText('Description')).not.toBeInTheDocument();
    expect(document.querySelector('svg')).not.toBeInTheDocument();
  });

  it('keeps only the newest content when it changes faster than it fades', async () => {
    const view = (title: string) => <EmptyState swapKey={title} title={title} />;
    const { rerender } = render(view('One'));
    for (const title of ['Two', 'Three', 'Two', 'One', 'Four']) rerender(view(title));
    await waitFor(() => expect(screen.getAllByRole('heading')).toHaveLength(1));
    expect(screen.getByRole('heading')).toHaveTextContent('Four');
  });

  // A new layer is how the new words fade in over the old ones.
  it('cross-fades new words also when they come with elements', () => {
    const view = (query: string) => (
      <EmptyState
        title={[query, ' not found']}
        description={
          <>
            No match for <strong data-testid="query">{query}</strong>.
          </>
        }
      />
    );
    const { rerender } = render(view('roadmap'));
    const first = screen.getByTestId('query');
    rerender(view('roadmap'));
    expect(screen.getByTestId('query')).toBe(first);
    rerender(view('budget'));
    const shown = screen.getAllByTestId('query').filter((node) => !node.closest('[inert]'));
    expect(shown).toHaveLength(1);
    expect(shown[0]).not.toBe(first);
    expect(screen.getByRole('heading', { name: 'budget not found' })).toBeInTheDocument();
  });

  it('keeps its icon until it is another one', () => {
    const First = () => <svg data-testid="first" />;
    const Second = () => <svg data-testid="second" />;
    const view = (icon: ReactNode) => <EmptyState title="Title" icon={icon} />;
    const { rerender } = render(view(<First />));
    const shown = screen.getByTestId('first');
    rerender(view(<First />));
    expect(screen.getByTestId('first')).toBe(shown);
    rerender(view(<Second />));
    expect(screen.getByTestId('second').closest('[inert]')).toBeNull();
    expect(screen.queryByTestId('first')?.closest('[inert]')).not.toBeNull();
  });

  it('cross-fades another action, not new props of the same one', () => {
    const view = (key: string, label: string) => (
      <EmptyState title="Title" action={<button key={key}>{label}</button>} />
    );
    const { rerender } = render(view('add', 'Add'));
    const first = screen.getByRole('button', { name: 'Add' });
    rerender(view('add', 'Adding'));
    expect(screen.getByRole('button', { name: 'Adding' })).toBe(first);
    rerender(view('clear', 'Clear'));
    const second = screen.getByRole('button', { name: 'Clear' });
    expect(second).not.toBe(first);
    expect(second.closest('[inert]')).toBeNull();
  });

  it('cross-fades one element of your own for another', () => {
    const view = (content: ReactNode) => <EmptyState title="Title">{content}</EmptyState>;
    const { rerender } = render(view(<p>Recent</p>));
    const first = screen.getByText('Recent');
    rerender(view(<p>Recently</p>));
    expect(screen.getByText('Recently')).toBe(first);
    rerender(view(<div>Archived</div>));
    expect(screen.getByText('Archived').closest('[inert]')).toBeNull();
    expect(screen.queryByText('Recently')?.closest('[inert]')).not.toBeNull();
  });

  it('leaves your own content in place when more joins it', async () => {
    const view = (error: boolean) => (
      <EmptyState title="Title">
        <input aria-label="Name" />
        {error && <p>Taken</p>}
      </EmptyState>
    );
    const { rerender } = render(view(false));
    await userEvent.type(screen.getByRole('textbox'), 'Lurt');
    rerender(view(true));
    expect(screen.getByRole('textbox')).toHaveValue('Lurt');
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('stays focusable while the window is away', async () => {
    function Once() {
      const [done, setDone] = useState(false);
      return (
        <>
          <EmptyState
            data-testid="empty"
            title="Title"
            action={done ? null : <button onClick={() => setDone(true)}>Once</button>}
          />
          <button>Next</button>
        </>
      );
    }
    render(<Once />);
    await userEvent.click(screen.getByRole('button', { name: 'Once' }));
    const root = screen.getByTestId('empty');
    // What a browser sends when its window loses focus: the element keeps it.
    fireEvent.blur(root);
    expect(root).toHaveAttribute('tabindex', '-1');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(root).not.toHaveAttribute('tabindex');
  });

  it('forwards its ref and the props of a div', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const onFocus = vi.fn();
    render(
      <EmptyState
        ref={ref}
        id="empty"
        data-testid="empty"
        data-own="yes"
        role="status"
        aria-label="Projects"
        className="bg-surface"
        style={{ marginTop: 4 }}
        tabIndex={0}
        onClick={onClick}
        onFocus={onFocus}
        title="Title"
      />,
    );
    const element = screen.getByRole('status', { name: 'Projects' });
    expect(ref.current).toBe(element);
    expect(element).toHaveAttribute('id', 'empty');
    expect(element).toHaveAttribute('data-own', 'yes');
    expect(element).toHaveClass('bg-surface', 'p-8');
    expect(element).toHaveStyle({ marginTop: '4px' });
    await userEvent.click(element);
    expect(onClick).toHaveBeenCalledOnce();
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it('takes a callback ref', () => {
    const ref = vi.fn();
    const { unmount } = render(<EmptyState ref={ref} title="Title" />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement));
    unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  it('keeps focus when the focused action is replaced', async () => {
    function Retry() {
      const [failed, setFailed] = useState(true);
      return (
        <EmptyState
          data-testid="empty"
          variant={failed ? 'error' : 'no-data'}
          title={failed ? 'Failed' : 'No projects'}
          action={<button onClick={() => setFailed(false)}>{failed ? 'Try again' : 'New'}</button>}
        />
      );
    }
    render(<Retry />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const root = screen.getByTestId('empty');
    expect(root).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'New' })).toHaveFocus();
    expect(root).not.toHaveAttribute('tabindex');
  });

  it('keeps focus when the focused action is taken away', async () => {
    function Once() {
      const [done, setDone] = useState(false);
      return (
        <EmptyState
          data-testid="empty"
          title="Title"
          action={done ? null : <button onClick={() => setDone(true)}>Once</button>}
        />
      );
    }
    render(<Once />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByTestId('empty')).toHaveFocus();
  });

  it('hands focus on when all of it leaves', async () => {
    function Leaving() {
      const [shown, setShown] = useState(true);
      return (
        <>
          <Presence present={shown}>
            <EmptyState
              title="Title"
              action={<button onClick={() => setShown(false)}>Add</button>}
            />
          </Presence>
          <button>Next</button>
        </>
      );
    }
    render(<Leaving />);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('heading')).not.toBeInTheDocument());
  });

  it('leaves focus alone where nothing under it is replaced', async () => {
    const view = (title: string) => (
      <>
        <input aria-label="Search" />
        <EmptyState title={title} action={<button>Act</button>} />
      </>
    );
    const { rerender } = render(view('One'));
    await userEvent.click(screen.getByRole('textbox'));
    rerender(view('Two'));
    expect(screen.getByRole('textbox')).toHaveFocus();
    await userEvent.tab();
    rerender(view('Three'));
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('takes the old content out of reach while it fades', () => {
    const { rerender } = render(<EmptyState role="status" swapKey="a" title="One" />);
    rerender(<EmptyState role="status" swapKey="b" title="Two" />);
    const old = screen.queryByText('One');
    // jsdom has no transitions, so it may be gone already.
    if (old) expect(old.closest('[inert]')).not.toBeNull();
    expect(screen.getByText('Two').closest('[inert]')).toBeNull();
  });

  it('works in Strict Mode and can unmount while it changes', () => {
    const error = vi.spyOn(console, 'error');
    const view = (type: 'error' | 'no-data') => (
      <StrictMode>
        <EmptyState variant={type} title={type} action={<button>Act</button>} />
      </StrictMode>
    );
    const { rerender, unmount } = render(view('no-data'));
    rerender(view('error'));
    expect(screen.getByRole('heading', { name: 'error' })).toBeInTheDocument();
    unmount();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('is accessible with its own content', async () => {
    render(
      <EmptyState title="Title" description="Description" action={<button>Act</button>}>
        <ul aria-label="Steps">
          <li>One</li>
        </ul>
      </EmptyState>,
    );
    await expectNoA11yViolations();
  });
});

describe('EmptyState in a shadow root', () => {
  it('takes the focus of an action that is taken away', () => {
    const state = (action: ReactNode) => (
      <EmptyState data-testid="empty" title="Title" action={action} />
    );
    const view = renderInShadow(state(<button type="button">Once</button>));
    view.getByRole('button', { name: 'Once' }).focus();
    view.rerender(state(null));
    const root = view.getByTestId('empty');
    expect(hasFocus(root)).toBe(true);
    // The blur of a window switch, which leaves the focus where it is.
    fireEvent.blur(root);
    expect(root).toHaveAttribute('tabindex', '-1');
  });
});
