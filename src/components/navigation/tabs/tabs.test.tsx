import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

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
