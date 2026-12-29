import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowLeft, Ellipsis, FileText, Phone } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Avatar } from '../avatar';
import {
  ChatComposer,
  type ChatComposerAttachment,
  type ChatComposerMessage,
} from './chat-composer';

const report: ChatComposerAttachment = { id: 'report', name: 'report.pdf' };
const many: ChatComposerAttachment[] = [
  'report.pdf',
  'notes.txt',
  'budget-2027.xlsx',
  'screenshot.png',
  'contract-final-v3.docx',
  'logo.svg',
  'meeting.ics',
  'brand-guidelines.pdf',
  'photo.jpg',
  'archive.zip',
].map((name) => ({ id: name, name }));
const lines = Array.from({ length: 12 }, (_, index) => `Line ${index + 1} of the message`);

const meta = {
  title: 'Data/ChatComposer',
  component: ChatComposer,
  args: {
    placeholder: 'Message',
    sendOnEnter: true,
    maxRows: 6,
    attachable: true,
    multiple: true,
    loading: false,
    disabled: false,
    readOnly: false,
  },
  argTypes: {
    placeholder: { control: 'text' },
    sendOnEnter: { control: 'boolean' },
    maxRows: { control: { type: 'number', min: 1, max: 12 } },
    attachable: { control: 'boolean' },
    multiple: { control: 'boolean' },
    accept: { control: 'text' },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    attachLabel: { control: 'text' },
    sendLabel: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-wide]]:w-auto">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

const Frame = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('w-80 max-w-full', className)}>{children}</div>
);

export const Playground: Story = {
  render: (args) => (
    <Frame>
      <ChatComposer {...args} />
    </Frame>
  ),
};

/** The four states of the Figma page, then disabled and read-only. */
export const AllStates: Story = {
  render: () => (
    <div data-wide="" className="flex flex-wrap items-center gap-8">
      {(
        [
          ['Empty', {}],
          ['Typing', { defaultValue: 'I’ll look at it now' }],
          ['Attaching', { defaultValue: 'Here is the report', defaultAttachments: [report] }],
          ['Loading', { defaultValue: 'I’ll look at it now', loading: true }],
          ['Disabled', { disabled: true }],
          ['Disabled, filled', { disabled: true, defaultValue: 'Here is the report' }],
          ['Read only', { readOnly: true, defaultValue: 'Here is the report' }],
        ] as const
      ).map(([state, props]) => (
        <div key={state} data-testid={state} className="flex w-80 flex-col gap-2">
          <span className="text-body-xs-semibold text-text-muted">{state}</span>
          <ChatComposer
            {...props}
            // Each has its own name on a page with several.
            aria-label={`Message, ${state}`}
            loadingLabel=""
          />
        </div>
      ))}
    </div>
  ),
};

/** It grows to six lines, then scrolls. The buttons stay with the last line. */
export const MultiLine: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Frame>
        <ChatComposer
          aria-label="Three lines"
          defaultValue={'First line\nSecond line\nThird line'}
        />
      </Frame>
      <Frame>
        <ChatComposer
          aria-label="Scrolling"
          defaultValue={lines.join('\n')}
          defaultAttachments={[report]}
          loading
          loadingLabel=""
        />
      </Frame>
    </div>
  ),
};

/** Pills wrap; past three rows they scroll. A long name ends in an ellipsis. */
export const ManyAttachments: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Frame>
        <ChatComposer aria-label="Many files" defaultAttachments={many} />
      </Frame>
      <Frame>
        <ChatComposer
          aria-label="Long name"
          defaultAttachments={[
            { id: 'long', name: 'the-quarterly-report-of-the-design-team-with-all-appendices.pdf' },
          ]}
        />
      </Frame>
    </div>
  ),
};

function Log({ messages }: { messages: ChatComposerMessage[] }) {
  return (
    <div role="log" aria-label="Sent" className="flex min-h-5 flex-col items-end gap-1.5">
      {messages.map((message, index) => (
        <div
          key={index}
          className="max-w-full rounded-[20px] rounded-ee-[6px] bg-accent px-3.5 py-2.5 text-body-md wrap-anywhere whitespace-pre-wrap text-on-accent"
        >
          {message.text}
          {message.attachments.map((attachment) => (
            <div key={attachment.id} className="text-body-xs">
              {attachment.name}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Delayed({ fail = false, delay }: { fail?: boolean; delay: number }) {
  const [messages, setMessages] = useState<ChatComposerMessage[]>([]);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Frame className="flex flex-col gap-3">
      <Log messages={messages} />
      <ChatComposer
        defaultValue="Here is the report"
        onSend={(message) => {
          setFailed(false);
          return new Promise<void>((resolve, reject) => {
            timer.current = setTimeout(() => {
              if (fail) {
                setFailed(true);
                reject(new Error('offline'));
              } else {
                setMessages((all) => [...all, message]);
                resolve();
              }
            }, delay);
          });
        }}
      />
      <p role="status" className="text-body-xs text-danger">
        {failed ? 'Not sent. Try again.' : ''}
      </p>
    </Frame>
  );
}

/** `onSend` returns a promise: the message is held until it settles. */
export const Sending: Story = { render: () => <Delayed delay={1500} /> };

/** A rejected promise keeps the message. */
export const SendFailing: Story = { render: () => <Delayed fail delay={600} /> };

function Controls() {
  const [value, setValue] = useState('');
  const [attachments, setAttachments] = useState<ChatComposerAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const next = useRef(0);
  return (
    <Frame className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            const name = many[next.current % many.length]!.name;
            setAttachments([...attachments, { id: `${next.current++}`, name }]);
          }}
        >
          Add file
        </Button>
        <Button variant="outline" onClick={() => setAttachments(attachments.slice(0, -1))}>
          Remove file
        </Button>
        <Button variant="outline" onClick={() => setValue(lines.slice(0, 4).join('\n'))}>
          Four lines
        </Button>
        <Button variant="outline" onClick={() => setValue('')}>
          Clear
        </Button>
        <Button variant="outline" onClick={() => setLoading(!loading)}>
          Toggle loading
        </Button>
      </div>
      <ChatComposer
        value={value}
        onValueChange={setValue}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        loading={loading}
      />
    </Frame>
  );
}

/** Controlled, with buttons that change it from outside. */
export const Motion: Story = { render: () => <Controls /> };

function InFormExample() {
  const [data, setData] = useState('');
  return (
    <Frame className="flex flex-col gap-3">
      <ChatComposer
        name="message"
        attachmentsName="files"
        defaultValue="Draft"
        defaultAttachments={[{ ...report, file: new File(['x'], 'report.pdf') }]}
        formProps={{
          id: 'chat',
          onSubmit: (event) => {
            const form = new FormData(event.currentTarget);
            const files = form.getAll('files') as File[];
            setData(`${String(form.get('message'))} | ${files.map((file) => file.name).join(', ')}`);
          },
        }}
      />
      <Button variant="outline" type="reset" form="chat" className="self-start">
        Reset
      </Button>
      <output aria-label="Submitted" className="text-body-sm text-text">
        {data}
      </output>
    </Frame>
  );
}

/** A form of its own: `name`, `attachmentsName`, reset. */
export const InForm: Story = { render: () => <InFormExample /> };

function Bubble({ mine, children }: { mine?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        'max-w-[80%] rounded-[20px] px-3.5 py-2.5 text-body-md',
        mine
          ? 'self-end rounded-ee-[6px] bg-accent text-on-accent'
          : 'self-start rounded-es-[6px] bg-row',
      )}
    >
      {children}
    </div>
  );
}

function Thread({ messages }: { messages: ChatComposerMessage[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
      <div role="log" aria-label="Conversation" className="flex flex-col gap-1.5">
        <span className="self-center text-body-xs-medium text-text-subtle">Today</span>
        <Bubble>Morning! Is the build ready?</Bubble>
        <Bubble mine>Yes, pushed it ten minutes ago.</Bubble>
        <div className="flex items-center gap-3 self-end rounded-[20px] rounded-ee-[6px] bg-accent py-2.5 ps-2.5 pe-4 text-on-accent">
          <span className="grid size-10 place-items-center rounded-full bg-surface-raised text-accent">
            <FileText aria-hidden className="size-4.5" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-body-sm-semibold">report.pdf</span>
            <span className="text-body-xs">2.4 MB</span>
          </span>
        </div>
        <Bubble>Great, checking now.</Bubble>
        {messages.map((message, index) => (
          <Bubble key={index} mine>
            <span className="wrap-anywhere whitespace-pre-wrap">
              {message.text || message.attachments.map((file) => file.name).join(', ')}
            </span>
          </Bubble>
        ))}
      </div>
    </div>
  );
}

function Window({ phone = false }: { phone?: boolean }) {
  const [messages, setMessages] = useState<ChatComposerMessage[]>([]);
  const name = phone ? 'Message, on the phone' : 'Message';
  return (
    <div
      className={cn(
        'flex h-160 flex-col gap-3 overflow-hidden bg-surface-raised shadow-soft-4',
        phone ? 'w-90 max-w-full rounded-[40px] px-2 pt-4 pb-5' : 'w-150 max-w-full rounded-2xl p-5',
      )}
    >
      <div className="flex items-center gap-3">
        {phone ? (
          <IconButton aria-label="Back" variant="ghost" className="text-text">
            <ArrowLeft className="rtl:rotate-180" />
          </IconButton>
        ) : null}
        <Avatar size="lg" color="violet" initials="ON" />
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-body-md-semibold">Ola Nowak</span>
          {phone ? null : <span className="text-body-xs text-success">Online</span>}
        </div>
        <IconButton aria-label="Call" variant="ghost" className="text-text">
          <Phone />
        </IconButton>
        {phone ? null : (
          <IconButton aria-label="More" variant="ghost" className="text-text">
            <Ellipsis />
          </IconButton>
        )}
      </div>
      <Thread messages={messages} />
      <ChatComposer
        aria-label={name}
        onSend={(message) => setMessages((all) => [...all, message])}
      />
    </div>
  );
}

/** The two windows of the Figma page, with bubbles of plain markup. */
export const ChatWindow: Story = {
  render: () => (
    <div data-wide="" className="flex flex-wrap gap-8">
      <Window />
      <Window phone />
    </div>
  ),
};
