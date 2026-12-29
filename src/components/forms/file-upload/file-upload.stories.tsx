import type { Meta, StoryObj } from '@storybook/react-vite';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '../button';
import { Field, Form } from '../field';
import { Dropzone } from './dropzone';
import { FileRow } from './file-row';
import { FileRowList } from './file-row-list';
import { FileUpload, type FileRowState } from './file-upload';

const MB = 1024 * 1024;
const hint = 'PNG, PDF or MP4, up to 25 MB';
const accept = 'image/png,application/pdf,video/mp4';

/** A file of a given size that takes no memory. */
function fakeFile(name: string, type: string, size: number) {
  const file = new File(['lurt'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

/** Stands in for a server: a file with "fail" in its name fails the first time. */
function useUploads() {
  const [uploads, setUploads] = useState<ReadonlyMap<File, FileRowState>>(new Map());
  const timers = useRef(new Map<File, ReturnType<typeof setInterval>>());
  const tried = useRef(new Set<File>());

  const stop = useCallback((file: File) => {
    clearInterval(timers.current.get(file));
    timers.current.delete(file);
  }, []);

  const start = useCallback(
    (file: File) => {
      stop(file);
      const first = !tried.current.has(file);
      tried.current.add(file);
      let progress = 0;
      const set = (state: FileRowState) => setUploads((all) => new Map(all).set(file, state));
      set({ status: 'uploading', progress });
      timers.current.set(
        file,
        setInterval(() => {
          progress += 8;
          if (first && file.name.includes('fail') && progress > 50) {
            stop(file);
            set({ status: 'failed' });
          } else if (progress >= 100) {
            stop(file);
            set({ status: 'done' });
          } else set({ status: 'uploading', progress });
        }, 250),
      );
    },
    [stop],
  );

  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearInterval);
  }, []);

  return { uploads, start, stop };
}

const meta = {
  title: 'Forms/FileUpload',
  component: FileUpload,
  args: {
    multiple: true,
    description: hint,
    accept,
    maxSize: 25 * MB,
    disabled: false,
  },
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    accept: { control: 'text' },
    maxSize: { control: 'number' },
    maxFiles: { control: 'number' },
    multiple: { control: 'boolean' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    error: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none max-sm:p-3">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Uploads that are made up: a file with "fail" in its name fails once. */
export const Playground: Story = {
  render: function Render(args) {
    const { uploads, start, stop } = useUploads();
    return (
      <div className="w-90 max-w-full">
        <FileUpload
          {...args}
          getFileState={(file) => uploads.get(file)}
          onFilesAdded={(files) => files.forEach(start)}
          onFileRemove={stop}
          onFileRetry={start}
        />
      </div>
    );
  },
};

/** Holds files over the dropzone inside, to show that state. */
function HeldOver({ children }: { children: ReactNode }) {
  return (
    <div
      ref={(element) => {
        const zone = element?.querySelector('[data-dropzone]');
        // There is no DataTransfer to make outside a browser.
        if (!zone || typeof DataTransfer !== 'function') return;
        const data = new DataTransfer();
        data.items.add(new File([''], 'a.png'));
        zone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: data }));
      }}
    >
      {children}
    </div>
  );
}

const zoneStates = ['Default', 'Drag over', 'Error', 'Disabled'] as const;

/** The matrix of the Figma page. */
export const AllStates: Story = {
  render: () => (
    <div data-matrix="" className="flex flex-col gap-10">
      <div className="grid grid-cols-[repeat(4,360px)] items-center gap-x-8 gap-y-3">
        {zoneStates.map((state) => (
          <span key={state} className="text-body-xs-semibold text-text-muted">
            {state}
          </span>
        ))}
        <div data-testid="default">
          <Dropzone multiple description={hint} preventPageDrop={false} />
        </div>
        <div data-testid="drag">
          <HeldOver>
            <Dropzone multiple description={hint} preventPageDrop={false} />
          </HeldOver>
        </div>
        <div data-testid="error">
          <Dropzone
            multiple
            description={hint}
            error="This file is too large"
            preventPageDrop={false}
          />
        </div>
        <div data-testid="disabled">
          <Dropzone multiple description={hint} disabled preventPageDrop={false} />
        </div>
      </div>
      <div className="grid grid-cols-[repeat(3,360px)] items-center gap-x-8 gap-y-3">
        {(['Uploading', 'Done', 'Failed'] as const).map((state) => (
          <span key={state} className="text-body-xs-semibold text-text-muted">
            {state}
          </span>
        ))}
        <div data-testid="uploading">
          <FileRow
            name="brand-video.mp4"
            size={19 * MB}
            type="video/mp4"
            progress={64}
            onRemove={() => {}}
          />
        </div>
        <div data-testid="done">
          <FileRow
            name="brand-video.mp4"
            size={19 * MB}
            type="video/mp4"
            status="done"
            onRemove={() => {}}
          />
        </div>
        <div data-testid="failed">
          <FileRow name="brand-video.mp4" type="video/mp4" status="failed" onRetry={() => {}} />
        </div>
      </div>
    </div>
  ),
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex w-102 max-w-full flex-col gap-3 rounded-xl bg-surface-raised p-6 shadow-soft-4 max-sm:p-3">
      <h2 className="text-label-xl font-semibold text-text">{title}</h2>
      {children}
    </div>
  );
}

/** The attachments of the Figma page, put together from the parts. */
export const Attachments: Story = {
  render: () => (
    <Card title="Attachments">
      <Dropzone multiple description={hint} accept={accept} />
      <FileRowList aria-label="Attachments">
        <FileRow
          key="cover"
          name="cover.png"
          size={2.4 * MB}
          type="image/png"
          status="done"
          onRemove={() => {}}
        />
        <FileRow
          key="video"
          name="brand-video.mp4"
          size={19 * MB}
          type="video/mp4"
          progress={64}
          onRemove={() => {}}
        />
        <FileRow
          key="contract"
          name="contract.pdf"
          type="application/pdf"
          status="failed"
          onRetry={() => {}}
        />
      </FileRowList>
    </Card>
  ),
};

const initial = [
  fakeFile('cover.png', 'image/png', 2.4 * MB),
  fakeFile('brand-video.mp4', 'video/mp4', 19 * MB),
  fakeFile('contract.pdf', 'application/pdf', 0.4 * MB),
];

const statusOf: Record<string, FileRowState> = {
  'brand-video.mp4': { status: 'uploading', progress: 64 },
  'contract.pdf': { status: 'failed' },
};

/** Files that are there from the start, to take away one by one. */
export const Files: Story = {
  render: (args) => (
    <div className="w-90 max-w-full">
      <FileUpload
        {...args}
        defaultValue={initial}
        getFileState={(file) => statusOf[file.name]}
        onFileRetry={() => {}}
      />
    </div>
  ),
};

const oneState: FileRowState[] = [
  { status: 'uploading', progress: 10 },
  { status: 'uploading', progress: 70 },
  { status: 'done' },
  { status: 'failed' },
];

/** One row through its states, by hand. */
export const RowStates: Story = {
  render: function Render() {
    const [at, setAt] = useState(0);
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4">
        <Button variant="outline" onClick={() => setAt((at + 1) % oneState.length)}>
          Next state
        </Button>
        <FileRow
          name="brand-video.mp4"
          size={19 * MB}
          type="video/mp4"
          {...oneState[at]}
          onRemove={() => setAt(0)}
          onRetry={() => setAt(0)}
        />
      </div>
    );
  },
};

/** A native form: the chosen files are submitted with it, and reset takes them back. */
export const InForm: Story = {
  render: function Render(args) {
    const [sent, setSent] = useState('');
    return (
      <form
        className="flex w-90 max-w-full flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const files = new FormData(event.currentTarget).getAll('attachments') as File[];
          setSent(files.map((file) => file.name).join(', '));
        }}
      >
        <FileUpload {...args} name="attachments" required />
        <div className="flex gap-2">
          <Button type="submit">Send</Button>
          <Button type="reset" variant="outline">
            Reset
          </Button>
        </div>
        <output className="text-body-sm text-text-muted">{sent && `Sent: ${sent}`}</output>
      </form>
    );
  },
};

/** Inside a `Field` of a `Form`: its label, message and validation. */
export const InField: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    return (
      <Form
        className="w-90 max-w-full"
        onSubmit={(event) => {
          event.preventDefault();
          const files = new FormData(event.currentTarget).getAll('contract') as File[];
          setSent(files.map((file) => file.name).join(', '));
        }}
      >
        <Field name="contract" label="Contract" description="The signed copy.">
          <Dropzone required accept=".pdf" description="PDF, up to 25 MB" />
        </Field>
        <Button type="submit" className="self-start">
          Send
        </Button>
        <output className="text-body-sm text-text-muted">{sent && `Sent: ${sent}`}</output>
      </Form>
    );
  },
};

/** What is turned down, and how it is said. */
export const Limits: Story = {
  render: () => (
    <div className="w-90 max-w-full">
      <FileUpload
        multiple
        maxFiles={2}
        maxSize={MB}
        accept=".png,.pdf"
        description="Two PNG or PDF files, up to 1 MB each"
      />
    </div>
  ),
};

/** Long names wrap, and keep the buttons in place. */
export const LongNames: Story = {
  render: () => (
    <div className="w-90 max-w-full">
      <FileRowList>
        <FileRow
          key="a"
          name="Quarterly-financial-report-final-version-reviewed-by-everyone-2026.pdf"
          size={3 * MB}
          progress={32}
          onRemove={() => {}}
        />
        <FileRow
          key="b"
          name="Zdjęcia z bardzo długiego wyjazdu integracyjnego całego zespołu.png"
          size={3 * MB}
          status="done"
          onRemove={() => {}}
        />
        <FileRow
          key="c"
          name="IMG_20261228_094512_HDR_edited_edited_again.mp4"
          status="failed"
          onRemove={() => {}}
          onRetry={() => {}}
        />
      </FileRowList>
    </div>
  ),
};
