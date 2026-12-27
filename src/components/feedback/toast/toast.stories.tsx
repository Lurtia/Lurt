import type { Meta, StoryObj } from '@storybook/react-vite';
import { X } from 'lucide-react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button';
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
            loading: { title: 'Uploading', description: '3 of 8 files.', data: { close: false } },
            success: {
              title: 'Upload finished',
              description: 'All 8 files are in.',
              data: { close: true },
            },
            error: { title: 'Could not save', description: 'Check your connection.' },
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
        <div className={toastMessage}>{message}</div>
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
