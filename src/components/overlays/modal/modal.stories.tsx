import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Presence } from '../../../lib/presence';
import { Button } from '../../forms/button';
import { Checkbox } from '../../forms/checkbox';
import { Select } from '../../forms/select';
import { TextField } from '../../forms/text-field';
import { Modal, ModalClose, ModalContent, ModalTrigger, type ModalVariant } from './modal';

const types: ModalVariant[] = ['info', 'confirm', 'danger', 'form'];

const examples: Record<ModalVariant, { title: string; description: string; action: string }> = {
  info: {
    title: 'What is new',
    description: 'We added dark mode and twelve new components.',
    action: 'Got it',
  },
  confirm: {
    title: 'Publish changes?',
    description: 'Everyone with access will see the new version.',
    action: 'Publish',
  },
  danger: {
    title: 'Delete project?',
    description: 'This removes the project and all its files. You cannot undo it.',
    action: 'Delete',
  },
  form: {
    title: 'New project',
    description: 'Give your project a name. You can change it later.',
    action: 'Create',
  },
};

function Content({ variant: type, container }: { variant: ModalVariant; container?: HTMLElement | null }) {
  const { title, description, action } = examples[type];
  return (
    <ModalContent
      title={title}
      description={description}
      container={container ?? undefined}
      initialFocus={container ? false : undefined}
      finalFocus={container ? false : undefined}
      actions={
        <>
          {type === 'info' ? null : (
            <ModalClose render={<Button variant="ghost" size="md" />}>Cancel</ModalClose>
          )}
          <ModalClose
            render={<Button variant={type === 'danger' ? 'danger' : 'primary'} size="md" />}
          >
            {action}
          </ModalClose>
        </>
      }
    >
      {type === 'form' ? <TextField size="md" label="Name" placeholder="Placeholder" /> : null}
    </ModalContent>
  );
}

function Demo({ type }: { type: ModalVariant }) {
  return (
    <Modal variant={type}>
      <ModalTrigger render={<Button variant="secondary" size="md" className="capitalize" />}>
        {type}
      </ModalTrigger>
      <Content variant={type} />
    </Modal>
  );
}

const meta = {
  title: 'Overlays/Modal',
  component: Modal,
  argTypes: { variant: { control: 'inline-radio', options: types } },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { variant: 'info' },
  render: ({ variant = 'info' }) => <Demo type={variant} />,
};

/** Open and close each type. */
export const Types: Story = {
  render: () => (
    <div className="flex gap-3 rounded-xl bg-surface p-6">
      {types.map((type) => (
        <Demo key={type} type={type} />
      ))}
    </div>
  ),
};

/** The Figma matrix: each dialog is held open over its own patch of page. */
function Frame({ type }: { type: ModalVariant }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-body-xs-semibold text-text-muted capitalize">{type}</figcaption>
      {/* The transform keeps the fixed backdrop inside the frame. */}
      <div ref={setContainer} className="h-90 w-130 transform-gpu overflow-hidden rounded-xl">
        {container ? (
          <Modal variant={type} modal={false} open disablePointerDismissal>
            <Content variant={type} container={container} />
          </Modal>
        ) : null}
      </div>
    </figure>
  );
}

export const AllStates: Story = {
  render: () => (
    <div className="grid w-max grid-cols-2 gap-6 rounded-xl bg-surface p-6">
      {types.map((type) => (
        <Frame key={type} type={type} />
      ))}
    </div>
  ),
};

const unbroken = 'Pneumonoultramicroscopicsilicovolcanoconiosis'.repeat(2);

/** Long words, more text than fits the screen and labels that wrap. */
export const LongContent: Story = {
  render: () => (
    <Modal variant="form">
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Long content</ModalTrigger>
      <ModalContent
        title={`Rename the project ${unbroken}`}
        description={`It is now called ${unbroken}. ${'The new name shows everywhere. '.repeat(12)}`}
        actions={
          <>
            <ModalClose render={<Button variant="ghost" size="md" />}>
              Keep the name it has today
            </ModalClose>
            <ModalClose render={<Button size="md" />}>
              Rename the project and tell everyone who has access
            </ModalClose>
          </>
        }
      >
        {Array.from({ length: 8 }, (_, index) => (
          <TextField key={index} size="md" label={`Alias ${index + 1}`} />
        ))}
      </ModalContent>
    </Modal>
  ),
};

const steps = [
  { title: 'Invite people', description: 'They get an email with a link.', action: 'Invite' },
  {
    title: 'Check who you invite',
    description: 'Everyone below can read, comment and edit. You can change that for each of them later.',
    action: 'Send',
  },
  { title: 'Sent', description: '', action: 'Done' },
];

function Steps() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState(false);
  const [note, setNote] = useState(false);
  const { title, description, action } = steps[step]!;
  return (
    <Modal
      variant="form"
      onOpenChangeComplete={(open) => {
        if (open) return;
        setStep(0);
        setError(false);
        setNote(false);
      }}
    >
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Invite</ModalTrigger>
      <ModalContent
        title={title}
        description={description}
        actions={
          <>
            <Button variant="ghost" size="md" onClick={() => setStep((step + 1) % steps.length)}>
              Next step
            </Button>
            <ModalClose render={<Button size="md" />}>{action}</ModalClose>
          </>
        }
      >
        {step === 0 ? (
          <TextField size="md" label="Email" error={error ? 'Enter an email address.' : undefined} />
        ) : null}
        {step < 2 ? (
          <div className="flex gap-2">
            <Button variant="soft" onClick={() => setError(!error)}>
              Toggle error
            </Button>
            <Button variant="soft" onClick={() => setNote(!note)}>
              Toggle note
            </Button>
          </div>
        ) : null}
        {note ? (
          <p className="text-body-sm text-text-muted">
            Guests cannot see other guests. They can leave at any time.
          </p>
        ) : null}
      </ModalContent>
    </Modal>
  );
}

/** Content that changes while the modal is open: its height eases. */
export const ContentChanges: Story = { render: () => <Steps /> };

function Profile() {
  const [work, setWork] = useState(false);
  const [back, setBack] = useState(false);
  return (
    <Modal onOpenChangeComplete={(open) => !open && (setWork(false), setBack(false))}>
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Profile</ModalTrigger>
      <ModalContent
        title="Profile"
        actions={
          <>
            {back ? (
              <Button variant="ghost" size="md" data-row="back" onClick={() => setBack(false)}>
                Back
              </Button>
            ) : null}
            <ModalClose render={<Button size="md" />}>Save</ModalClose>
          </>
        }
      >
        <TextField size="md" label="Name" />
        {work ? (
          <div data-row="company">
            <TextField size="md" label="Company" />
          </div>
        ) : null}
        <Checkbox label="Work account" checked={work} onCheckedChange={setWork} />
        <Checkbox label="Came from the list" checked={back} onCheckedChange={setBack} />
      </ModalContent>
    </Modal>
  );
}

/** A field joins and leaves the middle of a form, and a button the row of actions. */
export const RowsComeAndGo: Story = { render: () => <Profile /> };

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" rx="12" fill="gray"/></svg>',
)}`;

function Reveals() {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const toggle = (name: string) => () => setOn({ ...on, [name]: !on[name] });
  const note = 'Only people you invite can open it.';
  return (
    <Modal>
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Details</ModalTrigger>
      <ModalContent title="Details">
        <p data-row="hidden" hidden={!on.hidden} className="text-body-sm text-text-muted">
          {note}
        </p>
        <p data-row="class" className={`text-body-sm text-text-muted ${on.class ? '' : 'hidden'}`}>
          {note}
        </p>
        <p
          data-row="style"
          className="text-body-sm text-text-muted"
          style={{ display: on.style ? undefined : 'none' }}
        >
          {note}
        </p>
        <div>
          {/* Deeper than a child of the body, which only its height follows. */}
          <p hidden={!on.inside} className="pb-2 text-body-sm text-text-muted">
            {note}
          </p>
          {on.picture ? <img alt="" src={picture} className="mx-auto block" /> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {['hidden', 'class', 'style', 'inside', 'picture'].map((name) => (
            <Button key={name} variant="soft" data-toggle={name} onClick={toggle(name)}>
              Toggle {name}
            </Button>
          ))}
        </div>
      </ModalContent>
    </Modal>
  );
}

/** Content shown by an attribute, a class or a style, and a picture that arrives. */
export const ShownInPlace: Story = { render: () => <Reveals /> };

/** A select and a second modal inside a modal. Escape closes the top one only. */
export const Nested: Story = {
  render: () => (
    <Modal variant="form">
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Edit project</ModalTrigger>
      <ModalContent
        title="Edit project"
        actions={<ModalClose render={<Button size="md" />}>Save</ModalClose>}
      >
        <Select
          size="md"
          label="Visibility"
          defaultValue="team"
          options={[
            { value: 'team', label: 'Team' },
            { value: 'public', label: 'Public' },
          ]}
        />
        <Modal variant="danger">
          <ModalTrigger render={<Button variant="soft" className="self-start" />}>
            Delete project
          </ModalTrigger>
          <ModalContent
            title="Delete project?"
            description="You cannot undo it."
            actions={
              <>
                <ModalClose render={<Button variant="ghost" size="md" />}>Cancel</ModalClose>
                <ModalClose render={<Button variant="danger" size="md" />}>Delete</ModalClose>
              </>
            }
          />
        </Modal>
      </ModalContent>
    </Modal>
  ),
};

const projects = ['Atlas', 'Borealis'];

/** `wait` is how long the server takes to delete; the row then fades out. */
function Projects({ wait = 0 }: { wait?: number }) {
  const [names, setNames] = useState(projects);
  const [target, setTarget] = useState('');
  const [open, setOpen] = useState(false);
  return (
    <Modal variant="danger" open={open} onOpenChange={setOpen}>
      <ul className="flex flex-col gap-2">
        {projects.map((name) => (
          <Presence key={name} present={names.includes(name)}>
            <li className="flex items-center gap-3 text-body-md motion-fade">
              {name}
              <ModalTrigger render={<Button variant="soft" />} onClick={() => setTarget(name)}>
                Delete {name}
              </ModalTrigger>
            </li>
          </Presence>
        ))}
      </ul>
      <ModalContent
        title={`Delete ${target}?`}
        actions={
          <>
            <ModalClose render={<Button variant="ghost" size="md" />}>Cancel</ModalClose>
            <ModalClose
              render={<Button variant="danger" size="md" />}
              onClick={() => {
                const remove = () => setNames((all) => all.filter((other) => other !== target));
                if (wait) setTimeout(remove, wait);
                else remove();
              }}
            >
              Delete
            </ModalClose>
          </>
        }
      />
    </Modal>
  );
}

/** Deleting takes the trigger away with it: focus moves to what is left. */
export const RemovesTrigger: Story = { render: () => <Projects /> };

/** The same, when the row only goes after the modal has closed. */
export const RemovesTriggerLater: Story = { render: () => <Projects wait={600} /> };

function Mounted() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button variant="secondary" size="md" onClick={() => setShown(true)}>
        Show
      </Button>
      {shown ? (
        <Modal defaultOpen onOpenChangeComplete={(open) => !open && setShown(false)}>
          <Content variant="confirm" />
        </Modal>
      ) : null}
    </>
  );
}

/** Mounted already open: it still fades in. */
export const MountedOpen: Story = { render: () => <Mounted /> };

function Rename() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(0);
  return (
    <div className="flex items-center gap-3">
      <Modal variant="form" open={open} onOpenChange={setOpen}>
        <ModalTrigger render={<Button variant="secondary" size="md" />}>Rename</ModalTrigger>
        <ModalContent
          title="Rename project"
          render={
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSaved((count) => count + 1);
                setOpen(false);
              }}
            />
          }
          actions={
            <Button type="submit" size="md">
              Save
            </Button>
          }
        >
          <TextField size="md" label="Name" />
        </ModalContent>
      </Modal>
      <output className="text-body-sm text-text-muted">Saved {saved} times</output>
    </div>
  );
}

/** A form as the dialog itself. It cannot be sent again while it closes. */
export const Form: Story = { render: () => <Rename /> };

function SaveAndClose() {
  const [saved, setSaved] = useState('');
  return (
    <div className="flex items-center gap-3">
      <Modal variant="form">
        <ModalTrigger render={<Button variant="secondary" size="md" />}>Edit</ModalTrigger>
        <ModalContent
          title="Edit name"
          actions={
            <ModalClose render={<Button type="submit" form="edit-name" size="md" />}>
              Save
            </ModalClose>
          }
        >
          <form
            id="edit-name"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(String(new FormData(event.currentTarget).get('name')));
            }}
          >
            <TextField size="md" label="Name" name="name" />
          </form>
        </ModalContent>
      </Modal>
      <output className="text-body-sm text-text-muted">{saved}</output>
    </div>
  );
}

/** The button both submits the form and closes the modal. */
export const SubmitAndClose: Story = { render: () => <SaveAndClose /> };
