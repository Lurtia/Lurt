import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';

import { Button } from '../button';
import { Form } from '../field';
import { PictureField, type PictureFieldProps } from './picture-field';

/** A picture that needs no network. */
const picture = (from: string, to: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${from}"/><circle cx="40" cy="32" r="15" fill="${to}"/><circle cx="40" cy="82" r="30" fill="${to}"/></svg>`,
  )}`;

const saved = picture('#2f54d8', '#dfe4fb');
const uploaded = picture('#0f7a54', '#d5f2e6');

const meta = {
  title: 'Forms/PictureField',
  component: PictureField,
  args: { label: 'Profile photo', helper: 'Square, at least 256 px' },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    shape: { control: 'inline-radio', options: ['circle', 'square'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
    initials: { control: 'text' },
    color: {
      control: 'select',
      options: [undefined, 'blue', 'violet', 'pink', 'green', 'amber', 'cyan'],
    },
    unavailable: { control: 'text' },
    disabled: { control: 'boolean' },
    maxSize: { control: 'number' },
    value: { control: false },
    defaultValue: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PictureField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-80 max-w-full">
      <PictureField {...args} />
    </div>
  ),
};

export const Saved: Story = {
  args: { defaultValue: saved },
  render: Playground.render!,
};

const cells: [string, PictureFieldProps][] = [
  ['empty', { helper: 'Square, at least 256 px' }],
  ['picture', { defaultValue: saved }],
  ['initials', { initials: 'AK', size: 'md' }],
  ['coloured', { initials: 'JS', color: 'violet' }],
  ['square', { shape: 'square', size: 'lg', helper: 'Your logo' }],
  ['error', { error: 'A photo is needed for your badge.' }],
  ['disabled', { disabled: true, defaultValue: saved, helper: 'Set by your admin.' }],
  ['unavailable', { unavailable: 'Needs a connection', defaultValue: saved }],
];

export const AllStates: Story = {
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(3,320px)] gap-x-10 gap-y-8">
      {cells.map(([state, props]) => (
        <div key={state} data-state-cell={state}>
          <span className="mb-3 block text-body-xs-semibold text-text-muted capitalize">
            {state}
          </span>
          <PictureField aria-label={`Photo, ${state}`} {...props} />
        </div>
      ))}
    </div>
  ),
};

/** Stands in for an upload: the file that was picked becomes a saved address. */
function Controlled() {
  const [value, setValue] = useState<File | string | null>(null);
  return (
    <div className="flex w-80 max-w-full flex-col items-start gap-4">
      <PictureField
        label="Profile photo"
        helper="Square, at least 256 px"
        maxSize={2 * 1024 * 1024}
        value={value}
        onValueChange={setValue}
      />
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setValue(uploaded)}>
          Finish upload
        </Button>
        <Button variant="secondary" onClick={() => setValue(saved)}>
          Load another
        </Button>
      </div>
    </div>
  );
}

export const Motion: Story = { render: () => <Controlled /> };

/** A connection that comes and goes: the field says why it waits. */
function Connection() {
  const [online, setOnline] = useState(false);
  return (
    <div className="flex w-80 max-w-full flex-col items-start gap-4 pt-10">
      <PictureField
        label="Profile photo"
        initials="AK"
        color="blue"
        {...(!online && { unavailable: 'Needs a connection' })}
      />
      <Button variant="secondary" onClick={() => setOnline((now) => !now)}>
        {online ? 'Go offline' : 'Go online'}
      </Button>
    </div>
  );
}

export const Unavailable: Story = { render: () => <Connection /> };

function FormDemo() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="flex w-80 max-w-full flex-col items-start gap-4"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const values = [...new FormData(event.currentTarget)].map(
          ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
        );
        setSent(values.join('&'));
      }}
    >
      <PictureField label="Profile photo" name="photo" required />
      <div className="flex gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="ghost">
          Reset
        </Button>
      </div>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </form>
  );
}

export const InForm: Story = { render: () => <FormDemo /> };

function LurtFormDemo() {
  const [sent, setSent] = useState('');
  return (
    <Form
      className="flex w-80 max-w-full flex-col items-start gap-4"
      onFormSubmit={(values) => {
        const photo = values.photo as File | string | null;
        setSent(photo === null || typeof photo === 'string' ? `${photo}` : photo.name);
      }}
    >
      <PictureField label="Profile photo" name="photo" required requiredMessage="Add a photo." />
      <Button type="submit">Save</Button>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </Form>
  );
}

export const InLurtForm: Story = { render: () => <LurtFormDemo /> };
