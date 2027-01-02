import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Ellipsis, LogOut, Plus } from 'lucide-react';
import { useState } from 'react';

import { Presence } from '../../../lib/presence';
import { Button, IconButton } from '../../forms/button';
import { Form } from '../../forms/field';
import { TextField } from '../../forms/text-field';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  type AlertDialogContentProps,
  type AlertDialogLayout,
  type AlertDialogTone,
} from './alert-dialog';

const tones: AlertDialogTone[] = ['neutral', 'warning', 'danger'];
const layouts: AlertDialogLayout[] = ['default', 'centered'];

const labels: Record<AlertDialogTone, { cancel: string; confirm: string }> = {
  neutral: { cancel: 'Cancel', confirm: 'Continue' },
  warning: { cancel: 'Stay', confirm: 'Leave page' },
  danger: { cancel: 'Cancel', confirm: 'Delete' },
};

const question = 'Are you sure?';
const consequence = 'This takes effect right away and cannot be undone from here.';

const later = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Content({
  tone = 'neutral',
  ...props
}: Partial<AlertDialogContentProps> & { tone?: AlertDialogTone }) {
  return (
    <AlertDialogContent
      tone={tone}
      title={question}
      description={consequence}
      cancelLabel={labels[tone].cancel}
      confirmLabel={labels[tone].confirm}
      {...props}
    />
  );
}

interface PlaygroundArgs {
  tone: AlertDialogTone;
  layout: AlertDialogLayout;
  showIcon: boolean;
  loading: boolean;
  title: string;
  description: string;
}

function Playable({ tone, layout, showIcon, loading, title, description }: PlaygroundArgs) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>Ask</AlertDialogTrigger>
      <Content
        tone={tone}
        layout={layout}
        loading={loading}
        title={title}
        description={description}
        {...(!showIcon && { icon: null })}
      />
    </AlertDialog>
  );
}

const meta = {
  title: 'Overlays/AlertDialog',
  component: AlertDialog,
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: StoryObj<PlaygroundArgs> = {
  args: {
    tone: 'neutral',
    layout: 'default',
    showIcon: true,
    loading: false,
    title: question,
    description: consequence,
  },
  argTypes: {
    tone: { control: 'inline-radio', options: tones },
    layout: { control: 'inline-radio', options: layouts },
  },
  render: (args) => <Playable {...args} />,
};

/** Open and close each tone in each layout. */
export const Tones: Story = {
  render: () => (
    <div className="grid w-max grid-cols-3 gap-3 rounded-xl bg-surface p-6">
      {layouts.flatMap((layout) =>
        tones.map((tone) => (
          <AlertDialog key={`${tone} ${layout}`}>
            <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
              {tone} {layout}
            </AlertDialogTrigger>
            <Content tone={tone} layout={layout} />
          </AlertDialog>
        )),
      )}
    </div>
  ),
};

/** Holds one dialog of the matrix open over its own patch of page. */
function Frame({
  tone,
  layout,
  loading,
}: {
  tone: AlertDialogTone;
  layout: AlertDialogLayout;
  loading: boolean;
}) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    // The transform keeps the fixed backdrop inside the frame.
    <div
      ref={setContainer}
      className={`w-120 transform-gpu overflow-hidden rounded-xl ${layout === 'centered' ? 'h-90' : 'h-70'}`}
    >
      {container ? (
        // A plain dialog that is not modal: twelve modal ones would fight for focus.
        <BaseDialog.Root modal={false} open disablePointerDismissal>
          <Content
            tone={tone}
            layout={layout}
            loading={loading}
            container={container}
            initialFocus={false}
            finalFocus={false}
          />
        </BaseDialog.Root>
      ) : null}
    </div>
  );
}

const rows = layouts.flatMap((layout) => [false, true].map((loading) => ({ layout, loading })));

/** The Figma matrix. */
export const AllStates: Story = {
  render: () => (
    <div className="grid w-max grid-cols-3 gap-6 rounded-xl bg-surface p-6">
      {rows.flatMap(({ layout, loading }) =>
        tones.map((tone) => (
          <Frame key={`${tone} ${layout} ${loading}`} tone={tone} layout={layout} loading={loading} />
        )),
      )}
    </div>
  ),
};

const projects = [
  ['Website redesign', '24 files · edited today'],
  ['Mobile app', '61 files · edited yesterday'],
  ['Brand guide', '12 files · edited on Monday'],
  ['Annual report', '8 files · edited in March'],
];

/** The row goes once the server has answered; focus moves on to what is left. */
export const DeleteProject: Story = {
  render: function Render() {
    const [gone, setGone] = useState<string[]>([]);
    return (
      <div className="flex max-w-190 flex-col gap-5 rounded-xl bg-bg p-4">
        <div className="flex h-14 items-center justify-between gap-3 rounded-full bg-surface-raised ps-6 pe-3 shadow-soft-4">
          <span className="text-heading-h5">Projects</span>
          <Button leadingIcon={<Plus />}>New project</Button>
        </div>
        <ul className="flex flex-col">
          {projects.map(([name, details]) => (
            <Presence key={name} present={!gone.includes(name!)}>
              <li className="pb-1 motion-fade">
                <div className="flex min-h-16 items-center justify-between gap-3 rounded-full bg-row ps-5 pe-3">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-body-md-medium">{name}</span>
                    <span className="text-body-xs text-text-muted">{details}</span>
                  </span>
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={<IconButton variant="ghost" aria-label={`Delete ${name}`} />}
                    >
                      <Ellipsis />
                    </AlertDialogTrigger>
                    <AlertDialogContent
                      tone="danger"
                      title="Delete this project?"
                      description="This removes 24 files and their history. It cannot be undone."
                      confirmLabel="Delete project"
                      onConfirm={async () => {
                        await later(1200);
                        setGone((all) => [...all, name!]);
                      }}
                    />
                  </AlertDialog>
                </div>
              </li>
            </Presence>
          ))}
        </ul>
      </div>
    );
  },
};

/** The confirm button waits for the name to be typed. Enter in the field confirms. */
export const TypeToConfirm: Story = {
  render: function Render() {
    const [typed, setTyped] = useState('');
    return (
      <AlertDialog onOpenChangeComplete={(open) => !open && setTyped('')}>
        <AlertDialogTrigger render={<Button variant="danger" size="md" />}>
          Delete workspace
        </AlertDialogTrigger>
        <AlertDialogContent
          tone="danger"
          title="Delete workspace"
          description="All projects, members and billing history of Acme Studio will be removed."
          confirmLabel="Delete workspace"
          confirmDisabled={typed !== 'acme-studio'}
          confirmProps={{ type: 'submit', form: 'delete-workspace' }}
          onConfirm={() => {}}
        >
          <form id="delete-workspace" onSubmit={(event) => event.preventDefault()}>
            <TextField
              size="md"
              label="Type acme-studio to confirm"
              placeholder="acme-studio"
              autoComplete="off"
              value={typed}
              onValueChange={setTyped}
            />
          </form>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

/**
 * The confirm button submits a `Form`, whose `onFormSubmit` answers for the
 * dialog: `false` keeps it open, over what the server said. Any password but
 * `atlas` is refused.
 */
export const PasswordToConfirm: Story = {
  render: function Render() {
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    return (
      <AlertDialog
        onOpenChangeComplete={(open) => {
          if (open) return;
          setPassword('');
          setErrors({});
        }}
      >
        <AlertDialogTrigger render={<Button variant="danger" size="md" />}>
          Close account
        </AlertDialogTrigger>
        <AlertDialogContent
          tone="danger"
          title="Close your account?"
          description="Your projects are removed for good."
          confirmLabel="Close account"
          confirmProps={{ type: 'submit', form: 'close-account' }}
        >
          <Form
            id="close-account"
            errors={errors}
            onFormSubmit={async () => {
              await later(600);
              if (password === 'atlas') return true;
              setPassword('');
              setErrors({ password: 'Wrong password.' });
              return false;
            }}
          >
            <TextField
              size="md"
              type="password"
              name="password"
              label="Password"
              required
              value={password}
              onValueChange={setPassword}
            />
          </Form>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

export const SignOutEverywhere: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" size="md" leadingIcon={<LogOut />} />}>
        Sign out everywhere
      </AlertDialogTrigger>
      <AlertDialogContent
        tone="warning"
        layout="centered"
        title="Sign out everywhere?"
        description="You will need to sign in again on every device."
        confirmLabel="Sign out"
      />
    </AlertDialog>
  ),
};

/**
 * A promise returned from `onConfirm` keeps the dialog pending until it settles.
 * The first try fails, and the dialog says so and stays.
 */
export const TransferOwnership: Story = {
  render: function Render() {
    const [failed, setFailed] = useState(false);
    const [error, setError] = useState('');
    return (
      <AlertDialog
        onOpenChangeComplete={(open) => {
          if (open) return;
          setFailed(false);
          setError('');
        }}
      >
        <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
          Transfer ownership
        </AlertDialogTrigger>
        <AlertDialogContent
          title="Transfer ownership?"
          description="Marek Nowak will control billing and members."
          confirmLabel="Transfer"
          onConfirm={async () => {
            setError('');
            await later(1000);
            if (failed) return;
            setFailed(true);
            setError('The server did not answer. Try again.');
            throw new Error('offline');
          }}
        >
          {error ? (
            <p role="alert" className="text-body-sm text-danger">
              {error}
            </p>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

/** The parent holds both states: `open` and `loading`. */
export const Controlled: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [done, setDone] = useState(0);
    return (
      <div className="flex items-center gap-3">
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
            Publish
          </AlertDialogTrigger>
          <AlertDialogContent
            title="Publish changes?"
            description="Everyone with access will see the new version."
            confirmLabel="Publish"
            loading={pending}
            onConfirm={(event) => {
              event.preventDefault();
              setPending(true);
              setTimeout(() => {
                setPending(false);
                setOpen(false);
                setDone((count) => count + 1);
              }, 1000);
            }}
          />
        </AlertDialog>
        <output className="text-body-sm text-text-muted">Published {done} times</output>
      </div>
    );
  },
};

function Changing() {
  const [tone, setTone] = useState(0);
  const [wordy, setWordy] = useState(false);
  const [icon, setIcon] = useState(true);
  const [note, setNote] = useState(false);
  const [pending, setPending] = useState(false);
  const [bare, setBare] = useState(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
        Change
      </AlertDialogTrigger>
      <AlertDialogContent
        tone={tones[tone]}
        title={wordy ? 'Are you completely sure that you want to go on with this?' : question}
        description={bare ? undefined : wordy ? `${consequence} ${consequence}` : consequence}
        confirmLabel={wordy ? 'Delete everything' : 'Delete'}
        loading={pending}
        onConfirm={(event) => event.preventDefault()}
        {...(!icon && { icon: null })}
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => setTone((tone + 1) % tones.length)}>
            Toggle tone
          </Button>
          <Button variant="soft" onClick={() => setWordy(!wordy)}>
            Toggle words
          </Button>
          <Button variant="soft" onClick={() => setIcon(!icon)}>
            Toggle icon
          </Button>
          <Button variant="soft" onClick={() => setNote(!note)}>
            Toggle note
          </Button>
          <Button variant="soft" onClick={() => setPending(!pending)}>
            Toggle pending
          </Button>
          <Button variant="soft" onClick={() => setBare(!bare)}>
            Toggle description
          </Button>
        </div>
        {note ? <p className="text-body-sm text-text-muted">Guests lose access at once.</p> : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Content, tone and state that change while the dialog is open. */
export const ContentChanges: Story = { render: () => <Changing /> };

/** The same in the centred layout. */
export const CentredChanges: Story = {
  render: function Render() {
    const [icon, setIcon] = useState(true);
    const [pending, setPending] = useState(false);
    return (
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
          Change
        </AlertDialogTrigger>
        <Content
          tone="danger"
          layout="centered"
          loading={pending}
          onConfirm={(event) => event.preventDefault()}
          {...(!icon && { icon: null })}
        >
          <div className="flex justify-center gap-2">
            <Button variant="soft" onClick={() => setIcon(!icon)}>
              Toggle icon
            </Button>
            <Button variant="soft" onClick={() => setPending(!pending)}>
              Toggle pending
            </Button>
          </div>
        </Content>
      </AlertDialog>
    );
  },
};

const unbroken = 'Pneumonoultramicroscopicsilicovolcanoconiosis'.repeat(2);

/** Long words, more text than fits the screen and labels that wrap. */
export const LongContent: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {layouts.map((layout) => (
        <AlertDialog key={layout}>
          <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
            Long {layout}
          </AlertDialogTrigger>
          <AlertDialogContent
            layout={layout}
            tone="danger"
            title={`Delete the project ${unbroken}`}
            description={`It is called ${unbroken}. ${'Everything in it goes with it. '.repeat(24)}`}
            cancelLabel="Keep the project as it is today"
            confirmLabel={`Delete the project and everything that is in it, ${unbroken}`}
          />
        </AlertDialog>
      ))}
    </div>
  ),
};

/** Labels that only just share a row: the spinner must not push one off it. */
export const TightActions: Story = {
  render: function Render() {
    const [pending, setPending] = useState(false);
    return (
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
          Tight
        </AlertDialogTrigger>
        <AlertDialogContent
          tone="danger"
          title="Delete workspace?"
          confirmLabel="Delete workspace"
          loading={pending}
          onConfirm={(event) => event.preventDefault()}
        >
          <Button variant="soft" onClick={() => setPending(!pending)}>
            Toggle pending
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
};

/** Without a description, and without a mark. */
export const Bare: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
        Discard
      </AlertDialogTrigger>
      <AlertDialogContent title="Discard the draft?" icon={null} confirmLabel="Discard" />
    </AlertDialog>
  ),
};

/** Asked from inside a modal: Escape closes the question only. */
export const Nested: Story = {
  render: () => (
    <Modal variant="form">
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Edit project</ModalTrigger>
      <ModalContent title="Edit project">
        <TextField size="md" label="Name" />
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="soft" className="self-start" />}>
            Delete project
          </AlertDialogTrigger>
          <AlertDialogContent
            tone="danger"
            title="Delete project?"
            description="You cannot undo it."
            confirmLabel="Delete"
            onConfirm={() => later(1500)}
          />
        </AlertDialog>
      </ModalContent>
    </Modal>
  ),
};

function Mounted() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button variant="secondary" size="md" onClick={() => setShown(true)}>
        Show
      </Button>
      {shown ? (
        <AlertDialog defaultOpen onOpenChangeComplete={(open) => !open && setShown(false)}>
          <Content />
        </AlertDialog>
      ) : null}
    </>
  );
}

/** Open from its first render: it still fades in. */
export const MountedOpen: Story = { render: () => <Mounted /> };
