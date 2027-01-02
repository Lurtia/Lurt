import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, ListFilter } from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '../../data/avatar';
import { Button } from '../../forms/button';
import { Switch } from '../../forms/switch';
import { TextField } from '../../forms/text-field';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../menu';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import { Picker } from '../picker';
import type { OverlayPlacement } from '../types';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover';

const placements: OverlayPlacement[] = ['top', 'bottom', 'left', 'right'];

const meta = {
  title: 'Overlays/Popover',
  component: PopoverContent,
  args: {
    title: 'Popover title',
    description: 'Short help or a few controls.',
    placement: 'top',
    align: 'center',
    arrow: true,
  },
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    placement: { control: 'inline-radio', options: placements },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    arrow: { control: 'boolean' },
    container: { control: false },
  },
} satisfies Meta<typeof PopoverContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="flex justify-center p-40">
      <Popover>
        <PopoverTrigger render={<Button variant="secondary" size="md" />}>Open</PopoverTrigger>
        <PopoverContent {...args} />
      </Popover>
    </div>
  ),
};

/** The Figma matrix: each panel is held open. */
export const AllStates: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <section ref={setContainer} className="relative w-max rounded-xl bg-surface p-6">
        <h2 className="mb-5 text-body-lg-semibold">Popover</h2>
        <div className="grid grid-cols-4">
          {placements.map((placement) => (
            <div key={placement} className="flex w-65 flex-col">
              <span className="text-body-xs-semibold text-text-muted capitalize">{placement}</span>
              <div className="flex h-44 items-center justify-center">
                {container ? (
                  <Popover open>
                    {/* Only something to hang the panel on. */}
                    <PopoverTrigger
                      aria-label={`Anchor of the ${placement} panel`}
                      tabIndex={-1}
                      nativeButton={false}
                      render={<span className={anchor[placement]} />}
                    />
                    <PopoverContent
                      placement={placement}
                      title="Popover title"
                      description="Short help or a few controls."
                      sideOffset={7}
                      container={container}
                      initialFocus={false}
                    />
                  </Popover>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  },
};

// Puts each anchor where the panel ends up centred in its cell.
const anchor: Record<OverlayPlacement, string> = {
  top: 'mt-24 h-px w-px',
  bottom: 'mb-24 h-px w-px',
  left: 'ml-57 h-px w-px',
  right: 'mr-57 h-px w-px',
};

function Setting({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-body-md">
      {label}
      <Switch size="md" defaultChecked={defaultChecked ?? false} />
    </label>
  );
}

const avatar = <Avatar size="lg" initials="MK" />;

export const Examples: Story = {
  render: () => (
    <div className="flex h-90 w-max items-start gap-10 rounded-xl bg-surface p-6">
      <Popover>
        <PopoverTrigger
          render={<Button variant="secondary" size="md" leadingIcon={<ListFilter />} />}
        >
          Filter
        </PopoverTrigger>
        <PopoverContent placement="bottom" align="start" arrow={false} title="Filter" className="gap-3.5">
          <Setting label="Show completed" defaultChecked />
          <Setting label="Only mine" />
          <Setting label="Include archived" />
          <div className="flex justify-end gap-2">
            <PopoverClose render={<Button variant="ghost" />}>Reset</PopoverClose>
            <PopoverClose render={<Button />}>Apply</PopoverClose>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger
          // It holds what the avatar shows.
          aria-label="Marek Kowal, MK"
          className="cursor-pointer rounded-full outline-hidden motion-state focus-visible:shadow-focus-accent"
        >
          {avatar}
        </PopoverTrigger>
        <PopoverContent placement="bottom" arrow={false} aria-label="Marek Kowal">
          <div className="flex items-center gap-3">
            {avatar}
            <div className="flex flex-col gap-0.5">
              <span className="text-label-lg font-semibold">Marek Kowal</span>
              <span className="text-body-xs text-text-muted">Product designer</span>
            </div>
          </div>
          <p className="text-body-sm leading-[normal] text-text-muted">
            Works on the design system and the mobile app.
          </p>
          <div className="flex gap-2">
            <Button>Message</Button>
            <Button variant="secondary">View profile</Button>
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger render={<Button size="md" />}>Share</PopoverTrigger>
        <PopoverContent
          placement="bottom"
          align="end"
          arrow={false}
          title="Share this project"
          className="w-80"
        >
          <TextField size="md" aria-label="Project link" readOnly value="lurt.dev/p/8f2k" />
          <Button variant="secondary" size="md" leadingIcon={<Copy />} className="self-start">
            Copy link
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

const button = <Button variant="secondary" size="md" />;

/**
 * Content that changes while the panel is open eases to its new height, and a
 * second trigger of the same popover takes the panel over.
 */
export const Motion: Story = {
  args: { title: 'Details', description: 'Updated a minute ago.' },
  render: function Render(args) {
    const [more, setMore] = useState(false);
    return (
      <div className="flex justify-center gap-40 px-40 py-70">
        <Popover onOpenChange={(open) => !open && setMore(false)}>
          <PopoverTrigger render={button}>Open</PopoverTrigger>
          <PopoverTrigger render={button}>Open here</PopoverTrigger>
          <PopoverContent {...args}>
            <Button variant="secondary" className="self-start" onClick={() => setMore(!more)}>
              {more ? 'Show less' : 'Show more'}
            </Button>
            {more ? (
              <p className="text-body-sm text-text-muted">
                Three people can edit this project and twelve more can view it. Changes are saved as
                you make them, and the history is kept for ninety days.
              </p>
            ) : null}
          </PopoverContent>
        </Popover>
      </div>
    );
  },
};

const people = {
  anna: {
    name: 'Anna Nowak',
    role: 'Product designer',
    note: 'Works on the design system and the mobile app, and answers on weekdays.',
  },
  jan: { name: 'Jan Lis', role: 'Engineer', note: 'Keeps the build green.' },
};

/**
 * A new title or description, and what another trigger brings as its payload,
 * cross-fade.
 */
export const Changing: Story = {
  render: function Render() {
    const [followed, setFollowed] = useState(false);
    return (
      <div className="flex justify-center gap-40 px-40 py-70">
        <Popover>
          {({ payload }) => {
            const person = (payload as typeof people.anna | undefined) ?? people.anna;
            return (
              <>
                <PopoverTrigger payload={people.anna} render={button}>
                  Anna
                </PopoverTrigger>
                <PopoverTrigger payload={people.jan} render={button}>
                  Jan
                </PopoverTrigger>
                <PopoverContent
                  placement="bottom"
                  title={followed ? `Following ${person.name}` : person.name}
                  description={person.role}
                >
                  <p className="text-body-sm text-text-muted">{person.note}</p>
                  <Button
                    variant="secondary"
                    className="self-start"
                    onClick={() => setFollowed(!followed)}
                  >
                    Follow
                  </Button>
                </PopoverContent>
              </>
            );
          }}
        </Popover>
      </div>
    );
  },
};

/** Focus stays in the panel when the control that has it goes. */
export const Removing: Story = {
  render: function Render() {
    const [names, setNames] = useState(['Anna Nowak', 'Jan Lis', 'Marek Kowal']);
    return (
      <div className="flex justify-center px-40 pt-10 pb-60">
        <Popover>
          <PopoverTrigger render={button}>Invited</PopoverTrigger>
          <PopoverContent placement="bottom" arrow={false} title="Invited">
            {names.map((name) => (
              <div key={name} className="flex items-center justify-between gap-2 text-body-md">
                {name}
                <Button
                  variant="ghost"
                  aria-label={`Remove ${name}`}
                  onClick={() => setNames(names.filter((other) => other !== name))}
                >
                  Remove
                </Button>
              </div>
            ))}
            {names.length === 0 ? (
              <p className="text-body-sm text-text-muted">Nobody is invited yet.</p>
            ) : null}
          </PopoverContent>
        </Popover>
      </div>
    );
  },
};

/** Long words wrap, and what does not fit the screen scrolls inside the panel. */
export const LongContent: Story = {
  render: () => (
    <div className="flex flex-wrap justify-center gap-4 p-10">
      <Popover>
        <PopoverTrigger render={button}>Long text</PopoverTrigger>
        <PopoverContent
          placement="bottom"
          title="Donaudampfschifffahrtsgesellschaftskapitänsmütze and a title that goes on"
          description={'A sentence that says the same thing once more. '.repeat(20)}
        >
          <span className="text-body-sm">
            https://lurt.dev/projects/8f2k/shares/anyone-with-this-very-long-link-can-view
          </span>
          <PopoverClose render={<Button className="self-start" />}>Done</PopoverClose>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger render={button}>Long list</PopoverTrigger>
        <PopoverContent placement="bottom" title="Members">
          <ul className="text-body-md">
            {Array.from({ length: 200 }, (_, index) => (
              <li key={index}>Member {index + 1}</li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

/** Every part is optional. A panel without a title is named after its trigger. */
export const Empty: Story = {
  render: () => (
    <div className="flex justify-center gap-4 p-40">
      <Popover>
        <PopoverTrigger render={button}>Title only</PopoverTrigger>
        <PopoverContent placement="left" title="Saved" description="" />
      </Popover>
      <Popover>
        <PopoverTrigger render={button}>Text only</PopoverTrigger>
        <PopoverContent description="Short help." />
      </Popover>
      <Popover>
        <PopoverTrigger render={button}>Controls only</PopoverTrigger>
        <PopoverContent arrow={false}>
          <PopoverClose render={<Button />}>Done</PopoverClose>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger render={button}>Nothing</PopoverTrigger>
        <PopoverContent title="" />
      </Popover>
    </div>
  ),
};

/** A panel fades away while its trigger is scrolled out of sight, and comes back with it. */
export const InScrollArea: Story = {
  render: () => (
    <div className="p-6">
      <div data-testid="area" className="h-48 w-72 overflow-auto rounded-xl bg-surface">
        <div className="flex h-[480px] items-start justify-center pt-24">
          <Popover>
            <PopoverTrigger render={button}>Open</PopoverTrigger>
            <PopoverContent placement="bottom" title="Popover title">
              <PopoverClose render={<Button className="self-start" />}>Done</PopoverClose>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  ),
};

/** Escape closes the popover first, then the dialog it is in. */
export const InModal: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={button}>Open dialog</ModalTrigger>
      <ModalContent title="Project settings">
        <Popover>
          <PopoverTrigger render={<Button variant="secondary" size="md" className="self-start" />}>
            Open
          </PopoverTrigger>
          <PopoverContent placement="bottom" title="Popover title">
            <PopoverClose render={<Button className="self-start" />}>Apply</PopoverClose>
          </PopoverContent>
        </Popover>
      </ModalContent>
    </Modal>
  ),
};

/**
 * Popups portalled into an element of your own, here a positioned one far below
 * their triggers: opening them leaves the page where it is.
 */
export const InContainer: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <div className="flex flex-col items-center">
        <div className="h-[900px]" />
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger render={button}>Open</PopoverTrigger>
            <PopoverContent container={container} placement="bottom" title="Popover title">
              {/* With no container of its own, it goes where the one around it is. */}
              <Popover>
                <PopoverTrigger render={<Button className="self-start" />}>More</PopoverTrigger>
                <PopoverContent placement="bottom" title="More of it">
                  <PopoverClose render={<Button className="self-start" />}>Done</PopoverClose>
                </PopoverContent>
              </Popover>
            </PopoverContent>
          </Popover>
          <Menu>
            <MenuTrigger render={button}>Actions</MenuTrigger>
            <MenuContent container={container}>
              <MenuItem>Rename</MenuItem>
            </MenuContent>
          </Menu>
          <Picker
            label="Assignee"
            trigger={
              <Button variant="secondary" size="md">
                Assign
              </Button>
            }
            options={[{ value: 'ada', label: 'Ada' }]}
            container={container}
          />
        </div>
        <div className="h-[900px]" />
        <div ref={setContainer} className="relative" />
      </div>
    );
  },
};
