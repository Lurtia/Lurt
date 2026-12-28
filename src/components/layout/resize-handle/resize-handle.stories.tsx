import type { Meta, StoryObj } from '@storybook/react-vite';
import { House, Mail } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import { Button } from '../../forms/button/button';
import { Sidebar, SidebarGroup, SidebarItem, SidebarNav } from '../../navigation/sidebar/sidebar';
import { SidebarContent, SidebarLayout } from '../../navigation/sidebar/sidebar-layout';
import { ResizeHandle, type ResizeHandleProps } from './resize-handle';

const meta = {
  title: 'Layout/ResizeHandle',
  component: ResizeHandle,
  args: { min: 200, max: 320, defaultValue: 240, step: 8, side: 'end', disabled: false },
  argTypes: {
    side: { control: 'inline-radio', options: ['start', 'end', 'top', 'bottom'] },
  },
} satisfies Meta<typeof ResizeHandle>;

export default meta;
type Story = StoryObj<typeof meta>;

const panel = 'relative shrink-0 rounded-xl bg-surface-raised shadow-soft-4';

/** A panel that takes its size from the handle, and what the handle reports. */
function Panel({ side = 'end', defaultValue, min, ...props }: ResizeHandleProps) {
  const [size, setSize] = useState(defaultValue ?? min);
  const [stored, setStored] = useState<number>();
  const horizontal = side === 'start' || side === 'end';

  return (
    <div className="flex w-160 flex-col gap-4 rounded-xl bg-bg p-6">
      <div
        className={
          horizontal
            ? `flex h-60 ${side === 'start' ? 'justify-end' : 'justify-start'}`
            : `flex h-100 flex-col ${side === 'top' ? 'justify-end' : 'justify-start'}`
        }
      >
        <div
          data-testid="panel"
          className={panel}
          style={horizontal ? { width: size } : { height: size }}
        >
          <p className="p-4 text-body-md">Panel</p>
          <ResizeHandle
            {...props}
            side={side}
            min={min}
            defaultValue={defaultValue}
            value={size}
            onValueChange={setSize}
            onValueCommitted={setStored}
          />
        </div>
      </div>
      <p className="text-body-sm text-text-muted">
        Size: <span data-testid="size">{size}</span> · Stored:{' '}
        <span data-testid="stored">{stored ?? '—'}</span>
      </p>
    </div>
  );
}

export const Playground: Story = { render: (args) => <Panel key={args.side} {...args} /> };

/** Under a panel, between `min` and `max` pixels tall. */
export const Height: Story = {
  args: { side: 'bottom', min: 120, max: 320, defaultValue: 200 },
  render: (args) => <Panel {...args} />,
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => <Panel {...args} />,
};

function ResizedByCaller(props: ResizeHandleProps) {
  const [size, setSize] = useState(240);

  return (
    <div className="flex w-160 flex-col items-start gap-4 rounded-xl bg-bg p-6">
      <div data-testid="panel" className={`h-40 ${panel}`} style={{ width: size }}>
        <ResizeHandle {...props} value={size} onValueChange={setSize} />
      </div>
      <Button variant="outline" onClick={() => setSize((width) => (width > 260 ? 208 : 320))}>
        Change width
      </Button>
    </div>
  );
}

/** A size set from outside eases in, as one set by a key does. */
export const FromOutside: Story = { render: (args) => <ResizedByCaller {...args} /> };

function ResizedSidebar(props: ResizeHandleProps) {
  // Read it from storage here, and write it in onValueCommitted.
  const [width, setWidth] = useState(240);

  return (
    <SidebarLayout className="h-100 w-160 rounded-xl">
      <Sidebar
        aria-label="Workspace"
        defaultValue="Home"
        variant="docked"
        style={{ '--sidebar-width': `${width}px` } as CSSProperties}
      >
        <SidebarNav>
          <SidebarGroup label="Workspace">
            <SidebarItem icon={<House />}>Home</SidebarItem>
            <SidebarItem icon={<Mail />}>Inbox</SidebarItem>
          </SidebarGroup>
        </SidebarNav>
        <ResizeHandle
          {...props}
          value={width}
          onValueChange={setWidth}
          aria-label="Resize sidebar"
        />
      </Sidebar>
      <SidebarContent />
    </SidebarLayout>
  );
}

/** A Sidebar whose width the reader chooses, through `--sidebar-width`. */
export const SidebarWidth: Story = {
  render: (args) => <ResizedSidebar {...args} />,
};
