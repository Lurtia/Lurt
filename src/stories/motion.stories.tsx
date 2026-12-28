// The motion utilities on the Base UI parts they are made for. Copy from here;
// these are bare demos, not the Lurt components.
import { Accordion } from '@base-ui/react/accordion';
import { Collapsible } from '@base-ui/react/collapsible';
import { Dialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { Menu } from '@base-ui/react/menu';
import { Popover } from '@base-ui/react/popover';
import { Tabs } from '@base-ui/react/tabs';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Tooltip } from '@base-ui/react/tooltip';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../components/forms/button';
import { Presence } from '../lib/presence';
import { useIndicator } from '../lib/use-indicator';

const meta = { title: 'Foundations/Motion', tags: ['!autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const popup = 'rounded-xl bg-surface-raised p-4 text-body-md shadow-float-label outline-hidden';
const trigger = <Button variant="secondary" size="md" />;

export const Popups: Story = {
  render: () => (
    <Tooltip.Provider>
      <div className="flex gap-3">
        <Tooltip.Root>
          <Tooltip.Trigger render={trigger}>Tooltip</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={8} className="z-modal">
              <Tooltip.Popup className="motion-pop rounded-full bg-surface-raised px-3 py-1.5 text-label-sm shadow-float-label">
                Copy link
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>

        <Popover.Root>
          <Popover.Trigger render={trigger}>Popover</Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} className="z-modal">
              <Popover.Popup className={`motion-pop ${popup}`}>Anchored content.</Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>

        <Menu.Root>
          <Menu.Trigger render={trigger}>Menu</Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={8} className="z-modal">
              <Menu.Popup className={`motion-pop flex w-48 flex-col gap-1 !p-2 ${popup}`}>
                {['Rename', 'Duplicate', 'Delete'].map((item) => (
                  <Menu.Item
                    key={item}
                    className="motion-state flex h-10 items-center rounded-full px-3 data-highlighted:bg-surface-hover"
                  >
                    {item}
                  </Menu.Item>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>

        <Dialog.Root>
          <Dialog.Trigger render={trigger}>Dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="motion-backdrop fixed inset-0 z-modal bg-overlay" />
            <Dialog.Popup
              className={`motion-dialog fixed top-1/2 left-1/2 z-modal w-80 -translate-x-1/2 -translate-y-1/2 ${popup}`}
            >
              <Dialog.Title className="text-heading-h4 mb-3">Delete project?</Dialog.Title>
              <Dialog.Close render={<Button size="md" />}>Close</Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>

        <Drawer.Root swipeDirection="right">
          <Drawer.Trigger render={trigger}>Drawer</Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Backdrop className="motion-backdrop fixed inset-0 z-modal bg-overlay" />
            <Drawer.Viewport className="fixed inset-0 z-modal flex justify-end p-2">
              <Drawer.Popup className={`motion-drawer-right w-80 ${popup}`}>
                <Drawer.Title className="text-heading-h4 mb-3">Filters</Drawer.Title>
                <Drawer.Close render={<Button size="md" />}>Close</Drawer.Close>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </Tooltip.Provider>
  ),
};

const segment =
  'relative h-8 cursor-pointer rounded-full px-4 text-label-sm outline-hidden motion-state focus-visible:shadow-focus-accent';

export const Indicators: Story = {
  render: function Render() {
    const [value, setValue] = useState('day');
    const { ref, style, hidden } = useIndicator<HTMLDivElement>('[data-pressed]');
    return (
      <div className="flex flex-col items-start gap-6">
        <Tabs.Root defaultValue="overview">
          <Tabs.List className="relative flex gap-1 rounded-full bg-surface p-1">
            <Tabs.Indicator className="motion-indicator rounded-full bg-accent" />
            {['overview', 'activity', 'members and roles'].map((tab) => (
              <Tabs.Tab key={tab} value={tab} className={`${segment} data-active:text-on-accent`}>
                {tab}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.Root>

        <ToggleGroup
          ref={ref}
          value={[value]}
          onValueChange={([next]) => next && setValue(next as string)}
          className="relative flex gap-1 rounded-full bg-surface p-1"
        >
          {style && (
            <span
              className="motion-indicator rounded-full bg-accent"
              style={style}
              data-hidden={hidden || undefined}
            />
          )}
          {['day', 'week', 'whole month'].map((item) => (
            <Toggle key={item} value={item} className={`${segment} data-pressed:text-on-accent`}>
              {item}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
    );
  },
};

export const Collapse: Story = {
  render: () => (
    <Accordion.Root className="flex w-96 flex-col gap-0.5">
      {['What is Lurt?', 'Is it free?'].map((question) => (
        <Accordion.Item key={question} className="rounded-xl bg-surface">
          <Accordion.Header>
            <Accordion.Trigger className="motion-state text-label-md w-full cursor-pointer rounded-xl p-4 text-left outline-hidden hover:bg-surface-hover focus-visible:shadow-focus-accent">
              {question}
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="motion-collapse">
            <div className="text-body-md px-4 pb-4 text-text-muted">
              A React UI library. This panel animates its height both ways.
              {/* A panel inside a panel keeps its own height. */}
              <Collapsible.Root>
                <Collapsible.Trigger className="motion-state text-label-sm mt-2 cursor-pointer rounded-full text-accent outline-hidden focus-visible:shadow-focus-accent">
                  Read more
                </Collapsible.Trigger>
                <Collapsible.Panel className="motion-collapse">
                  <p className="pt-2">A collapsible inside the accordion.</p>
                </Collapsible.Panel>
              </Collapsible.Root>
            </div>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  ),
};

export const PresenceDemo: Story = {
  name: 'Presence',
  render: function Render() {
    const [message, setMessage] = useState<string>();
    return (
      <div className="flex flex-col items-start gap-3">
        <Button size="md" onClick={() => setMessage(message ? undefined : 'Changes saved')}>
          Toggle message
        </Button>
        <Presence present={Boolean(message)}>
          <div className={`motion-from-bottom ${popup}`}>{message}</div>
        </Presence>
      </div>
    );
  },
};
