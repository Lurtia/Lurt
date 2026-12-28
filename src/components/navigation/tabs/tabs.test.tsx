import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import * as stories from './tabs.stories';

import { Tab, Tabs, TabsList, TabsPanel, type TabsProps } from './tabs';

const Example = (props: TabsProps) => (
  <Tabs defaultValue="overview" {...props}>
    <TabsList aria-label="Project">
      <Tab value="overview">Overview</Tab>
      <Tab value="activity">Activity</Tab>
      <Tab value="billing" disabled>
        Billing
      </Tab>
    </TabsList>
    <TabsPanel value="overview">Overview panel</TabsPanel>
    <TabsPanel value="activity">Activity panel</TabsPanel>
  </Tabs>
);

const tab = (name: string) => screen.getByRole('tab', { name });

describe('Tabs', () => {
  it('shows the panel of the selected tab', () => {
    render(<Example />);
    expect(screen.getByRole('tablist', { name: 'Project' })).toBeInTheDocument();
    expect(tab('Overview')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Overview' })).toHaveTextContent('Overview panel');
    expect(screen.queryByText('Activity panel')).not.toBeInTheDocument();
  });

  it('switches on click and removes the old panel', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.click(tab('Activity'));
    expect(onValueChange).toHaveBeenCalledWith('activity', expect.anything());
    expect(screen.getByText('Activity panel')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Overview panel')).not.toBeInTheDocument());
  });

  it('moves with the arrow keys and selects with Enter', async () => {
    render(<Example />);
    await userEvent.tab();
    expect(tab('Overview')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Activity')).toHaveFocus();
    expect(tab('Activity')).toHaveAttribute('aria-selected', 'false');
    await userEvent.keyboard('{Enter}');
    expect(tab('Activity')).toHaveAttribute('aria-selected', 'true');
  });

  it('does not select a disabled tab', async () => {
    render(<Example />);
    await userEvent.click(tab('Billing'));
    expect(tab('Billing')).toHaveAttribute('aria-selected', 'false');
    expect(tab('Billing')).toHaveAttribute('aria-disabled', 'true');
  });

  it('follows a controlled value', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value="overview" onValueChange={onValueChange} />);
    await userEvent.click(tab('Activity'));
    expect(tab('Overview')).toHaveAttribute('aria-selected', 'true');
    rerender(<Example value="activity" onValueChange={onValueChange} />);
    expect(tab('Activity')).toHaveAttribute('aria-selected', 'true');
  });

  it('eases its height from one panel to the next', async () => {
    // jsdom has no layout: the activity panel is the taller one.
    const offsetHeight = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        const open = this.querySelector('[role="tabpanel"]:not([inert])');
        return open?.textContent === 'Activity panel' ? 200 : 100;
      });
    const animate = vi.fn(() => ({ playState: 'finished', cancel() {} }));
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];

    render(<Example />);
    await userEvent.click(tab('Activity'));
    await waitFor(() => expect(animate).toHaveBeenCalled());
    expect(animate).toHaveBeenCalledWith(
      [
        { height: '100px', overflow: 'clip' },
        { height: '200px', overflow: 'clip' },
      ],
      expect.anything(),
    );

    offsetHeight.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  });

  it('has one sliding indicator, in the variant’s shape', () => {
    const { container, rerender } = render(<Example />);
    const indicators = () => container.querySelectorAll('.motion-indicator');
    expect(indicators()).toHaveLength(1);
    expect(indicators()[0]).toHaveClass('[--indicator-height:2px]');
    rerender(<Example variant="pill" />);
    expect(indicators()[0]).not.toHaveClass('[--indicator-height:2px]');
    expect(tab('Overview')).toHaveClass('h-9', 'data-active:text-on-accent');
  });
});

// Not a form control, has no popup, status message, loading or error state, and
// no built-in strings: those points of the definition of done do not apply.
describe('Tabs, definition of done', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('relates tabs and panels both ways', async () => {
    render(<Example />);
    const panel = screen.getByRole('tabpanel');
    await waitFor(() => expect(tab('Overview')).toHaveAttribute('aria-controls', panel.id));
    expect(panel).toHaveAttribute('aria-labelledby', tab('Overview').id);
    expect(panel).toHaveAttribute('tabindex', '0');
    await expectNoA11yViolations();
  });

  it('is one tab stop, and arrows, Home and End move in it', async () => {
    render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    expect(tab('Billing')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Overview')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(tab('Billing')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(tab('Overview')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveFocus();
  });

  it('enters the list on the selected tab, not where the arrows left it', async () => {
    render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    await waitFor(() => expect(tab('Overview')).toHaveFocus());
  });

  it('selects the first tab without a defaultValue', async () => {
    render(
      <Tabs>
        <TabsList aria-label="Project">
          <Tab value="overview">Overview</Tab>
          <Tab value="activity">Activity</Tab>
        </TabsList>
      </Tabs>,
    );
    await waitFor(() => expect(tab('Overview')).toHaveAttribute('aria-selected', 'true'));
  });

  it('moves focus to the neighbour of a removed tab', async () => {
    const Closable = () => {
      const [names, setNames] = useState(['One', 'Two', 'Three']);
      return (
        <Tabs defaultValue="One">
          <TabsList aria-label="Files">
            {names.map((name) => (
              <Tab
                key={name}
                value={name}
                onKeyDown={(event) => {
                  if (event.key === 'Delete') setNames(names.filter((other) => other !== name));
                }}
              >
                {name}
              </Tab>
            ))}
          </TabsList>
        </Tabs>
      );
    };
    render(<Closable />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Delete}');
    await waitFor(() => expect(tab('Three')).toHaveFocus());
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(tab('One')).toHaveFocus());
    expect(tab('One')).toHaveAttribute('tabindex', '0');
  });

  it('leaves focus alone when a tab goes after the user has left the list', async () => {
    const Removable = ({ names }: { names: string[] }) => (
      <Tabs defaultValue="One">
        <TabsList aria-label="Files">
          {names.map((name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ))}
        </TabsList>
      </Tabs>
    );
    const { rerender } = render(<Removable names={['One', 'Two']} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.click(document.body);
    rerender(<Removable names={['One']} />);
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(1));
    expect(document.body).toHaveFocus();
  });

  it('lets a removed tab and its panel leave as pictures of themselves', async () => {
    const finish: (() => void)[] = [];
    const animate = vi.fn(() => ({
      finished: new Promise<void>((resolve) => finish.push(resolve)),
      cancel: () => {},
    }));
    Element.prototype.animate = animate as unknown as Element['animate'];
    const Files = ({ names }: { names: string[] }) => (
      <Tabs value={names[0]}>
        <TabsList aria-label="Files">
          {names.map((name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ))}
        </TabsList>
        {names.map((name) => (
          <TabsPanel key={name} value={name}>
            {name} panel
          </TabsPanel>
        ))}
      </Tabs>
    );
    try {
      const { rerender } = render(<Files names={['One', 'Two']} />);
      const gone = screen.getByRole('tab', { name: 'One' });
      const panel = screen.getByRole('tabpanel');
      rerender(<Files names={['Two']} />);

      await waitFor(() => expect(gone).toBeInTheDocument());
      for (const picture of [gone, panel]) {
        expect(picture).toHaveAttribute('aria-hidden', 'true');
        expect(picture).toHaveAttribute('data-leaving');
        expect(picture).not.toHaveAttribute('id');
        expect(picture).not.toHaveAttribute('role');
      }
      expect(screen.getAllByRole('tab', { hidden: true })).toHaveLength(1);

      finish.forEach((resolve) => resolve());
      await waitFor(() => expect(gone).not.toBeInTheDocument());
      expect(panel).not.toBeInTheDocument();
    } finally {
      delete (Element.prototype as Partial<Element>).animate;
    }
  });

  describe('motion after mounting', () => {
    const animate = vi.fn(() => ({
      playState: 'finished',
      finished: new Promise<void>(() => {}),
      cancel() {},
    }));
    const painted = () => new Promise((resolve) => requestAnimationFrame(resolve));

    beforeEach(() => {
      Element.prototype.animate = animate as unknown as Element['animate'];
      // jsdom has no layout: every paragraph is 20px of height.
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return 20 * this.querySelectorAll('[role="tabpanel"]:not([inert]) p, :scope > p').length;
      });
    });
    afterEach(() => {
      delete (Element.prototype as Partial<Element>).animate;
      animate.mockClear();
      vi.restoreAllMocks();
    });

    const Report = ({ rows, card = false }: { rows: number; card?: boolean }) => {
      const panels = ['a', 'b'].map((name) => (
        <TabsPanel key={name} value={name}>
          {Array.from({ length: name === 'a' ? rows : 1 }, (_, index) => (
            <p key={index}>Row</p>
          ))}
        </TabsPanel>
      ));
      return (
        <Tabs defaultValue="a">
          <TabsList aria-label="Report">
            <Tab value="a">A</Tab>
            <Tab value="b">B</Tab>
          </TabsList>
          {card ? <div>{panels}</div> : panels}
        </Tabs>
      );
    };
    const heights = (from: string, to: string) => [
      { height: from, overflow: 'clip' },
      { height: to, overflow: 'clip' },
    ];

    it('eases the height when what a panel holds changes', async () => {
      const { rerender } = render(<Report rows={1} />);
      await painted();
      rerender(<Report rows={3} />);
      await waitFor(() =>
        expect(animate).toHaveBeenCalledWith(heights('20px', '60px'), expect.anything()),
      );
    });

    it('eases a panel in a wrapper itself, and lays the closing one over it', async () => {
      render(<Report rows={3} card />);
      const closing = screen.getByRole('tabpanel');
      await painted();
      await userEvent.click(tab('B'));
      await waitFor(() =>
        expect(animate).toHaveBeenCalledWith(heights('60px', '20px'), expect.anything()),
      );
      expect(animate.mock.instances[0]).toBe(screen.getByRole('tabpanel'));
      expect(closing.style.gridArea).toBe('auto');
      expect(closing.style.top).toBe('0px');
    });

    const Files = ({ names, value }: { names: string[]; value: string }) => (
      <Tabs value={value}>
        <TabsList aria-label="Files">
          {names.map((name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ))}
        </TabsList>
      </Tabs>
    );

    it('slides reordered tabs', async () => {
      // One is before two, wherever they are in the list.
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: HTMLElement,
      ) {
        const index = Array.from(this.parentElement?.querySelectorAll('[role="tab"]') ?? []);
        return new DOMRect(100 * index.indexOf(this), 0, 100, 36);
      });
      const { rerender } = render(<Files names={['One', 'Two']} value="One" />);
      await painted();
      rerender(<Files names={['Two', 'One']} value="One" />);
      await waitFor(() =>
        expect(animate).toHaveBeenCalledWith(
          [{ translate: '-100px' }, { translate: '0px' }],
          expect.anything(),
        ),
      );
    });

    it('fades the indicator out when nothing is selected, and in again', async () => {
      // Base UI shows the indicator only for a tab that has a size.
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(36);
      const { container, rerender } = render(<Files names={['One']} value="One" />);
      await painted();
      const fade = (from: number, to: number) => [{ opacity: from }, { opacity: to }];
      rerender(<Files names={['One']} value="" />);
      await waitFor(() => expect(animate).toHaveBeenCalledWith(fade(1, 0), expect.anything()));
      expect(container.querySelector('[data-leaving]')).toHaveAttribute('aria-hidden', 'true');
      rerender(<Files names={['One']} value="One" />);
      await waitFor(() => expect(animate).toHaveBeenCalledWith(fade(0, 1), expect.anything()));
    });
  });

  it('keeps focus that was in a panel when the value changes', async () => {
    const Steps = () => {
      const [value, setValue] = useState('first');
      return (
        <Tabs value={value}>
          <TabsList aria-label="Steps">
            <Tab value="first">First</Tab>
            <Tab value="second">Second</Tab>
          </TabsList>
          <TabsPanel value="first">
            <button type="button" onClick={() => setValue('second')}>
              Next
            </button>
          </TabsPanel>
          <TabsPanel value="second">Done</TabsPanel>
        </Tabs>
      );
    };
    render(<Steps />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByRole('tabpanel', { name: 'Second' })).toHaveFocus());
  });

  it('forwards refs, attributes and handlers from every part', async () => {
    const refs = [1, 2, 3, 4].map(() => createRef<never>());
    const [onFocus, onClick, onPanelClick] = [vi.fn(), vi.fn(), vi.fn()];
    const extra = (name: string) => ({
      'data-testid': name,
      id: `id-${name}`,
      className: `class-${name}`,
      style: { order: 1 },
    });
    render(
      <Tabs ref={refs[0]} defaultValue="a" {...extra('root')}>
        <TabsList ref={refs[1]} aria-label="Parts" onFocus={onFocus} {...extra('list')}>
          <Tab ref={refs[2]} value="a" onClick={onClick} {...extra('tab')}>
            A
          </Tab>
        </TabsList>
        <TabsPanel ref={refs[3]} value="a" onClick={onPanelClick} {...extra('panel')}>
          Panel
        </TabsPanel>
      </Tabs>,
    );
    await userEvent.click(screen.getByTestId('tab'));
    await userEvent.click(screen.getByTestId('panel'));
    expect([onFocus, onClick, onPanelClick].map((spy) => spy.mock.calls.length > 0)).toEqual([
      true,
      true,
      true,
    ]);
    ['root', 'list', 'tab', 'panel'].forEach((name, index) => {
      const element = screen.getByTestId(name);
      expect(refs[index]!.current).toBe(element);
      expect(element).toHaveClass(`class-${name}`);
      expect(element).toHaveAttribute('id', `id-${name}`);
      expect(element.style.order).toBe('1');
    });
  });

  it('does not submit a form', async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Example />
      </form>,
    );
    await userEvent.click(tab('Activity'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('takes no tabs, one tab and hundreds, in Strict Mode', async () => {
    const Many = ({ count }: { count: number }) => (
      <StrictMode>
        <Tabs defaultValue={0}>
          <TabsList aria-label="Many">
            {Array.from({ length: count }, (_, index) => (
              <Tab key={index} value={index}>
                {index}
              </Tab>
            ))}
          </TabsList>
          {count > 0 && <TabsPanel value={count - 1}>Last</TabsPanel>}
        </Tabs>
      </StrictMode>
    );
    const { rerender, unmount } = render(<Many count={0} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    rerender(<Many count={1} />);
    expect(screen.getAllByRole('tab')).toHaveLength(1);
    rerender(<Many count={300} />);
    await userEvent.click(tab('299'));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Last');
    // Mid-switch: nothing is left behind to throw.
    unmount();
  });

  it('renders the selection on the server, and marks it until it is measured', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(<Example variant="pill" />);
    expect(html.querySelector('[aria-selected="true"]')).toHaveTextContent('Overview');
    expect(html.querySelector('[role="tabpanel"]')).toHaveTextContent('Overview panel');
    expect(html.querySelector('[data-indicator]')).toHaveAttribute('hidden');
  });
});
