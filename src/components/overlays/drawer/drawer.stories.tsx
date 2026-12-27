import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Bell,
  Copy,
  Folder,
  Link,
  Pencil,
  Settings,
  Share2,
  Trash2,
  Users,
  House,
} from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';

import { Button } from '../../forms/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  type DrawerSide,
  type DrawerVariant,
} from './drawer';

const sides: DrawerSide[] = ['right', 'left', 'bottom', 'top'];
const variants: DrawerVariant[] = ['edge', 'floating'];

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  argTypes: {
    side: { control: 'inline-radio', options: sides },
    variant: { control: 'inline-radio', options: variants },
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

const placeholder = (
  <div className="flex flex-col gap-2.5">
    <span className="h-3 w-full rounded-full bg-row-hover" />
    <span className="h-3 w-4/5 rounded-full bg-row-hover" />
    <span className="h-3 w-9/10 rounded-full bg-row-hover" />
  </div>
);

function Footer() {
  return (
    <>
      <DrawerClose render={<Button variant="ghost" />}>Cancel</DrawerClose>
      <DrawerClose render={<Button />}>Save</DrawerClose>
    </>
  );
}

function Demo({ side, variant }: { side: DrawerSide; variant: DrawerVariant }) {
  return (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button variant="secondary" size="md" className="capitalize" />}>
        {side}
      </DrawerTrigger>
      <DrawerContent title="Drawer title" footer={side === 'top' ? undefined : <Footer />}>
        {placeholder}
      </DrawerContent>
    </Drawer>
  );
}

export const Playground: Story = {
  args: { side: 'right', variant: 'edge' },
  render: ({ side = 'right', variant = 'edge' }) => <Demo side={side} variant={variant} />,
};

/** Open each side of both styles; swipe a drawer back to its edge to close it. */
export const Sides: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[80px_repeat(4,auto)] items-center gap-3 rounded-xl bg-surface p-6">
      {variants.map((variant) => (
        <Fragment key={variant}>
          <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
          {sides.map((side) => (
            <Demo key={side} side={side} variant={variant} />
          ))}
        </Fragment>
      ))}
    </div>
  ),
};

/** A drawer held open inside a phone-sized frame. */
function Frame({
  side,
  variant = 'edge',
  title,
  footer,
  className,
  children,
  label,
}: {
  side: DrawerSide;
  variant?: DrawerVariant;
  title: string;
  footer?: boolean;
  className?: string;
  children: ReactNode;
  label: string;
}) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <figure className="flex flex-col items-center gap-2.5">
      {/* The transform keeps the fixed backdrop inside the frame. */}
      <div
        ref={setContainer}
        className="h-160 w-80 transform-gpu overflow-hidden rounded-[40px] bg-bg shadow-soft-4"
      >
        {container ? (
          <Drawer side={side} variant={variant} modal={false} open disablePointerDismissal>
            <DrawerContent
              title={title}
              className={className}
              container={container}
              initialFocus={false}
              finalFocus={false}
              footer={footer ? <Footer /> : undefined}
            >
              {children}
            </DrawerContent>
          </Drawer>
        ) : null}
      </div>
      <figcaption className="text-label-sm text-text-muted">{label}</figcaption>
    </figure>
  );
}

export const AllStates: Story = {
  render: () => (
    <div className="grid w-max grid-cols-4 gap-8 rounded-xl bg-surface p-6">
      {variants.flatMap((variant) =>
        sides.map((side) => (
          <Frame
            key={`${variant}-${side}`}
            side={side}
            variant={variant}
            title="Drawer title"
            footer={side !== 'top'}
            className={side === 'bottom' || side === 'top' ? 'h-65' : undefined}
            label={`${variant} · ${side}`}
          >
            {placeholder}
          </Frame>
        )),
      )}
    </div>
  ),
};

function Rows({ rows, active }: { rows: [ReactNode, string][]; active?: string }) {
  return rows.map(([icon, label]) => (
    <button
      key={label}
      type="button"
      className={
        label === active
          ? 'flex h-11 shrink-0 items-center gap-3 rounded-full bg-accent px-3.5 text-body-md-medium text-on-accent [&_svg]:size-4.5'
          : 'flex h-11 shrink-0 cursor-pointer items-center gap-3 rounded-full px-3.5 text-body-md-medium outline-hidden motion-state hover:bg-surface-hover focus-visible:shadow-focus-accent [&_svg]:size-4.5 [&_svg]:text-text-muted'
      }
    >
      {icon}
      {label}
    </button>
  ));
}

const actions: [ReactNode, string][] = [
  [<Share2 key="i" />, 'Share'],
  [<Link key="i" />, 'Copy link'],
  [<Pencil key="i" />, 'Rename'],
  [<Copy key="i" />, 'Duplicate'],
  [<Trash2 key="i" />, 'Delete'],
];

const navigation: [ReactNode, string][] = [
  [<House key="i" />, 'Home'],
  [<Folder key="i" />, 'Projects'],
  [<Users key="i" />, 'Team'],
  [<Bell key="i" />, 'Notifications'],
  [<Settings key="i" />, 'Settings'],
];

export const Examples: Story = {
  render: () => (
    <div className="grid w-max grid-cols-3 gap-8 rounded-xl bg-surface p-6">
      <Frame side="left" title="Lurt" className="w-66" label="Left · navigation">
        <Rows rows={navigation} active="Home" />
      </Frame>
      <Frame side="bottom" title="Actions" className="h-90" label="Bottom · half">
        <Rows rows={actions} />
      </Frame>
      <Frame side="bottom" variant="floating" title="Actions" label="Floating · bottom">
        <Rows rows={actions} />
      </Frame>
    </div>
  ),
};
