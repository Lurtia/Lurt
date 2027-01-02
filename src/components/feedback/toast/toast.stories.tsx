import type { Meta, StoryObj } from '@storybook/react-vite';
import { X } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button';
import { Modal, ModalContent, ModalTrigger } from '../../overlays/modal';
import { dismissStyles } from '../shared/dismiss-styles';
import { ToastProvider, useToastManager, type ToastPosition } from './toast';
import {
  ToastBody,
  toastMessage,
  toastRow,
  toastSurface,
  toastTitle,
  type ToastTone,
} from './toast-card';

const tones: ToastTone[] = ['neutral', 'success', 'warning', 'danger', 'info', 'loading'];
const positions: ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

const meta = {
  title: 'Feedback/Toast',
  component: ToastProvider,
  args: { position: 'bottom-right', limit: 3, timeout: 5000 },
  argTypes: {
    position: { control: 'select', options: positions },
    toastManager: { control: false },
  },
} satisfies Meta<typeof ToastProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

type ToastOptions = Parameters<ReturnType<typeof useToastManager>['add']>[0];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Buttons() {
  const toast = useToastManager();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tones.map((tone) => (
        <Button
          key={tone}
          size="md"
          variant="secondary"
          onClick={() =>
            toast.add({
              type: tone === 'neutral' ? undefined : tone,
              title: `${tone[0]!.toUpperCase()}${tone.slice(1)} toast`,
              description: 'One line of detail.',
            })
          }
        >
          {tone}
        </Button>
      ))}
      <Button
        size="md"
        onClick={() => {
          void toast.promise(wait(2500), {
            loading: { title: 'Uploading', description: '3 of 8 files.', data: { closeButton: false } },
            success: {
              title: 'Upload finished',
              description: 'All 8 files are in.',
              data: { closeButton: true },
            },
            error: {
              title: 'Could not save',
              description: 'Check your connection.',
              data: { closeButton: true },
            },
          });
        }}
      >
        Promise
      </Button>
      <Button size="md" variant="ghost" onClick={() => toast.close()}>
        Close all
      </Button>
    </div>
  );
}

/** Add, stack, hover (pauses the timers), swipe or dismiss. */
export const Playground: Story = {
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <Buttons />
      </div>
    </ToastProvider>
  ),
};

function Sample({
  tone,
  title,
  message,
  close = true,
}: {
  tone: ToastTone;
  title: string;
  message: string;
  close?: boolean;
}) {
  return (
    <div className={cn('w-85', toastSurface, toastRow)}>
      <ToastBody
        tone={tone}
        close={
          close ? (
            <span className="-m-2 shrink-0">
              <button type="button" aria-label="Close" className={cn(dismissStyles)}>
                <X aria-hidden />
              </button>
            </span>
          ) : null
        }
      >
        <div className={toastTitle}>{title}</div>
        <div className={cn(toastMessage, 'mt-0.5')}>{message}</div>
      </ToastBody>
    </div>
  );
}

/** The cards of the Figma page, laid out flat. */
export const Tones: Story = {
  render: () => (
    <div className="flex w-max flex-col gap-5">
      <div className="grid w-max grid-cols-3 gap-6 rounded-xl bg-surface p-6">
        {tones.map((tone) => (
          <Sample key={tone} tone={tone} title="Toast title" message="One line of detail." />
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-xl bg-surface p-6">
        <Sample tone="success" title="Project created" message="Lurt is ready." />
        <Sample tone="loading" title="Uploading" message="3 of 8 files." close={false} />
        <Sample tone="danger" title="Could not save" message="Check your connection." />
      </div>
    </div>
  ),
};

const updates = [
  { title: 'Uploading', description: '3 of 8 files.', type: 'loading' },
  {
    title: 'Upload failed',
    description:
      'The connection dropped after the third file. Check your network, then start the upload again.',
    type: 'danger',
  },
  { title: 'Upload finished', description: undefined, type: 'success' },
  { title: 'Upload finished', description: 'All 8 files are in.', type: 'success' },
];

function MotionControls() {
  const toast = useToastManager();
  const [count, setCount] = useState(0);
  const [step, setStep] = useState(0);
  const [closed, setClosed] = useState<{ id: string; title: ReactNode }>();
  const newest = toast.toasts.find((item) => item.transitionStatus !== 'ending');
  const oldest = [...toast.toasts].reverse().find((item) => item.transitionStatus !== 'ending');
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="md"
        onClick={() => {
          setCount(count + 1);
          toast.add({
            id: `toast-${count + 1}`,
            title: `Toast ${count + 1}`,
            description: 'One line of detail.',
          });
        }}
      >
        Add
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() => {
          if (!oldest) return;
          setStep(step + 1);
          toast.update(oldest.id, updates[step % updates.length]!);
        }}
      >
        Update oldest
      </Button>
      <Button size="md" variant="secondary" onClick={() => newest && toast.close(newest.id)}>
        Close newest
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() => {
          if (!oldest) return;
          setClosed({ id: oldest.id, title: oldest.title });
          toast.close(oldest.id);
        }}
      >
        Close oldest
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() =>
          closed && toast.add({ ...closed, description: 'One line of detail.' })
        }
      >
        Add it again
      </Button>
      <Button size="md" variant="ghost" onClick={() => toast.close()}>
        Close all
      </Button>
    </div>
  );
}

/** Adding, updating and closing in a stack that never times out. */
export const Motion: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <MotionControls />
      </div>
    </ToastProvider>
  ),
};

function ShowButton({ label, options }: { label: string; options: ToastOptions[] }) {
  const toast = useToastManager();
  return (
    <Button size="md" onClick={() => options.forEach((item) => toast.add(item))}>
      {label}
    </Button>
  );
}

function ActionControls() {
  const toast = useToastManager();
  const [last, setLast] = useState('Nothing pressed yet');
  const [id, setId] = useState<string>();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="md"
        onClick={() =>
          setId(
            toast.add({
              title: 'Issue deleted',
              description: 'LUR-12 was moved to the bin.',
              actionProps: { children: 'Undo', onClick: () => setLast('Undone') },
            }),
          )
        }
      >
        Delete
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() =>
          setId(
            toast.add({
              type: 'success',
              title: 'Issue created',
              actionProps: { children: 'Open', onClick: () => setLast('Opened') },
            }),
          )
        }
      >
        Create
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() => id && toast.update(id, { actionProps: { children: 'View changes' } })}
      >
        Rename action
      </Button>
      <Button
        size="md"
        variant="secondary"
        onClick={() => id && toast.update(id, { actionProps: undefined })}
      >
        Remove action
      </Button>
      <span className="text-body-sm text-text-muted">{last}</span>
    </div>
  );
}

/** A button on the toast, to take something back or to open what was made. */
export const WithAction: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <ActionControls />
      </div>
    </ToastProvider>
  ),
};

/** Long lines and a word with nowhere to break wrap inside the card. */
export const LongContent: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <ShowButton
          label="Show long content"
          options={[
            {
              type: 'warning',
              title: 'Your storage is almost full and new uploads will be refused soon',
              description:
                'Delete files you no longer need, or move to a larger plan to keep uploading without interruptions.',
            },
            {
              type: 'info',
              title: 'Donaudampfschifffahrtsgesellschaftskapitänsmützenhalter',
              description: 'https://example.com/a/very/long/address/with-no-place-to-break-it-at-all',
            },
          ]}
        />
      </div>
    </ToastProvider>
  ),
};

/** A message longer than the window is tall scrolls in its toast. */
export const TallMessage: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <ShowButton
          label="Show a long report"
          options={[
            {
              type: 'danger',
              title: 'Import failed',
              description: 'One more row could not be read. '.repeat(80),
            },
          ]}
        />
      </div>
    </ToastProvider>
  ),
};

/** A title alone, a message alone, and neither. */
export const MissingParts: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <ShowButton
          label="Show missing parts"
          options={[
            { title: 'Title only' },
            { description: 'A message without a title.' },
            { type: 'success' },
          ]}
        />
      </div>
    </ToastProvider>
  ),
};

function SaveButton() {
  const toast = useToastManager();
  return (
    <Button size="md" onClick={() => toast.add({ type: 'success', title: 'Saved' })}>
      Save
    </Button>
  );
}

/** A toast raised from a dialog: closing it leaves the dialog open. */
export const OverAModal: Story = {
  args: { timeout: 0 },
  render: (args) => (
    <ToastProvider {...args}>
      <div className="h-96">
        <Modal>
          <ModalTrigger render={<Button size="md">Open dialog</Button>} />
          <ModalContent title="Settings" actions={<SaveButton />} />
        </Modal>
      </div>
    </ToastProvider>
  ),
};
