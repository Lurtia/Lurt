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
import { TextField } from '../../forms/text-field';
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
      <DrawerContent title="Drawer title" actions={side === 'top' ? undefined : <Footer />}>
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
  actions,
  className,
  children,
  label,
}: {
  side: DrawerSide;
  variant?: DrawerVariant;
  title: string;
  actions?: boolean;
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
              actions={actions ? <Footer /> : undefined}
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
            actions={side !== 'top'}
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

const paragraph =
  'Invoices are sent on the first working day of the month to the address on the account.';
const longWord = 'Pneumonoultramicroscopicsilicovolcanoconiosis_20261231.pdf';

/** What does not fit scrolls between the title and the footer; long words break. */
export const LongContent: Story = {
  args: { side: 'right' },
  render: ({ side = 'right', variant = 'edge' }) => (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button variant="secondary" />}>Open</DrawerTrigger>
      <DrawerContent
        title={`A title long enough to need a second line, about ${longWord}`}
        description={`${paragraph} ${longWord}`}
        actions={
          <>
            <DrawerClose render={<Button variant="ghost" />}>Keep the current settings</DrawerClose>
            <DrawerClose render={<Button />}>Save and notify everyone</DrawerClose>
          </>
        }
      >
        {Array.from({ length: 30 }, (_, index) => (
          <p key={index} className="text-body-md">
            {index + 1}. {paragraph}
          </p>
        ))}
      </DrawerContent>
    </Drawer>
  ),
};

/** A title alone: no description, content or footer. */
export const TitleOnly: Story = {
  args: { side: 'bottom' },
  render: ({ side = 'bottom', variant = 'edge' }) => (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button variant="secondary" />}>Open</DrawerTrigger>
      <DrawerContent title="Nothing here yet" />
    </Drawer>
  ),
};

function Files() {
  const [count, setCount] = useState(2);
  return (
    <>
      <div className="flex shrink-0 gap-2">
        <Button variant="secondary" onClick={() => setCount(count + 3)}>
          Add files
        </Button>
        <Button variant="ghost" onClick={() => setCount(Math.max(count - 3, 0))}>
          Remove files
        </Button>
      </div>
      {Array.from({ length: count }, (_, index) => (
        <p key={index} className="shrink-0 text-body-md">
          File {index + 1}
        </p>
      ))}
    </>
  );
}

/** A sheet is as tall as its content, and eases when that changes. */
export const ChangingContent: Story = {
  args: { side: 'bottom' },
  render: ({ side = 'bottom', variant = 'edge' }) => (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button variant="secondary" />}>Open</DrawerTrigger>
      <DrawerContent title="Upload">
        <Files />
      </DrawerContent>
    </Drawer>
  ),
};

const receipt = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" rx="12" fill="#888"/></svg>',
)}`;

function Invoice({ side, variant }: { side: DrawerSide; variant: DrawerVariant }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(false);
  const [image, setImage] = useState(false);
  return (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button variant="secondary" />}>Open</DrawerTrigger>
      <DrawerContent
        title={editing ? 'Edit invoice' : 'Invoice'}
        description={editing ? 'Nothing is sent until you save.' : undefined}
        actions={editing ? <Button onClick={() => setEditing(false)}>Save</Button> : undefined}
      >
        <Button variant="secondary" className="shrink-0" onClick={() => setEditing(!editing)}>
          {editing ? 'Discard' : 'Edit'}
        </Button>
        <Button variant="ghost" className="shrink-0" onClick={() => setNote(!note)}>
          Toggle note
        </Button>
        {/* Shown by an attribute: no element is added. */}
        <p hidden={!note} className="h-100 shrink-0 text-body-md">
          {paragraph}
        </p>
        <Button variant="ghost" className="shrink-0" onClick={() => setImage(!image)}>
          Toggle receipt
        </Button>
        {image ? <img alt="Receipt" src={receipt} className="w-60 shrink-0 self-center" /> : null}
      </DrawerContent>
    </Drawer>
  );
}

/** The title, description and footer fade as they change, and a sheet follows. */
export const ChangingParts: Story = {
  args: { side: 'bottom' },
  render: ({ side = 'bottom', variant = 'edge' }) => <Invoice side={side} variant={variant} />,
};

/** Escape closes the drawer on top only, and focus goes back where it was. */
export const Nested: Story = {
  render: () => (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary" />}>Open</DrawerTrigger>
      <DrawerContent title="Settings">
        <Drawer side="bottom">
          <DrawerTrigger render={<Button variant="secondary" className="self-start" />}>
            Advanced
          </DrawerTrigger>
          <DrawerContent title="Advanced" actions={<Footer />}>
            {placeholder}
          </DrawerContent>
        </Drawer>
      </DrawerContent>
    </Drawer>
  ),
};

function Unsaved() {
  const [open, setOpen] = useState(false);
  const [saves, setSaves] = useState(0);
  return (
    <div className="flex items-center gap-3">
      <Drawer
        open={open}
        onOpenChange={(next, { reason }) => (next || reason === 'close-press') && setOpen(next)}
      >
        <DrawerTrigger render={<Button variant="secondary" />}>Edit</DrawerTrigger>
        <DrawerContent
          title="Unsaved changes"
          description="Only the buttons close this drawer."
          actions={
            <DrawerClose render={<Button onClick={() => setSaves(saves + 1)} />}>Save</DrawerClose>
          }
        />
      </Drawer>
      <output className="text-body-md">Saved {saves} times</output>
    </div>
  );
}

/** Controlled: a parent that refuses to close keeps the drawer where it is. */
export const Controlled: Story = { render: () => <Unsaved /> };

function SaveAndClose() {
  const [saved, setSaved] = useState('');
  return (
    <div className="flex items-center gap-3">
      <Drawer>
        <DrawerTrigger render={<Button variant="secondary" />}>Edit</DrawerTrigger>
        <DrawerContent
          title="Edit name"
          actions={
            <DrawerClose render={<Button type="submit" form="drawer-edit-name" />}>
              Save
            </DrawerClose>
          }
        >
          <form
            id="drawer-edit-name"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(String(new FormData(event.currentTarget).get('name')));
            }}
          >
            <TextField label="Name" name="name" />
          </form>
        </DrawerContent>
      </Drawer>
      <output className="text-body-md">{saved}</output>
    </div>
  );
}

/** The button both submits the form and closes the drawer. */
export const SubmitAndClose: Story = { render: () => <SaveAndClose /> };
