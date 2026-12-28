import type { Meta, StoryObj } from '@storybook/react-vite';
import { Music, Sun, Tag } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { Field, Form } from '../field';
import { Slider, type SliderProps } from './slider';

const meta = {
  title: 'Forms/Slider',
  component: Slider,
  args: { label: 'Volume', showValue: true, helper: 'Helper text', defaultValue: 60 },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    showValue: { control: 'boolean' },
    disabled: { control: 'boolean' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    defaultValue: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70 max-w-full">
      <Slider {...args} />
    </div>
  ),
};

const states = ['default', 'hover', 'focus', 'disabled'] as const;

/** As on the design page: the end thumb is the one under the pointer or in focus. */
export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-index]:last-of-type"],
      focusVisible: ["[data-state-cell='focus'] [data-index]:last-of-type input"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[repeat(4,240px)] gap-x-12 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {[60, [23, 77]].map((value) =>
        states.map((state) => (
          <div key={`${value} ${state}`} data-state-cell={state}>
            <Slider
              aria-label={`${state} ${Array.isArray(value) ? 'range' : 'value'}`}
              defaultValue={value}
              disabled={state === 'disabled'}
            />
          </div>
        )),
      )}
    </div>
  ),
};

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="w-82 max-w-full rounded-xl bg-surface-raised p-6 shadow-soft-4">{children}</div>
  );
}

const title = (icon: ReactNode, text: string) => (
  <span className="flex items-center gap-2 [&_svg]:size-4.5 [&_svg]:text-text-muted">
    {icon}
    {text}
  </span>
);

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <Panel>
        <Slider
          label={title(<Music aria-hidden />, 'Volume')}
          showValue
          defaultValue={70}
          formatValue={(value) => `${value}%`}
        />
      </Panel>
      <Panel>
        <Slider
          label={title(<Tag aria-hidden />, 'Price range')}
          showValue
          max={600}
          step={10}
          defaultValue={[120, 460]}
          formatValue={(value) => `$${value}`}
          scale={['$0', '$150', '$300', '$450', '$600']}
        />
      </Panel>
      <Panel>
        <Slider
          label={title(<Sun aria-hidden />, 'Brightness')}
          showValue
          defaultValue={40}
          formatValue={(value) => `${value}%`}
          scale={['Min', 'Max']}
        />
      </Panel>
    </div>
  ),
};

/** Few steps, a range that must keep a distance, and a message of the field. */
export const Variants: Story = {
  render: () => (
    <div className="flex w-70 max-w-full flex-col gap-4">
      <Slider label="Rating" showValue max={5} defaultValue={2} />
      <Slider label="Hours" showValue defaultValue={[20, 60]} minStepsBetweenValues={10} />
      <Slider label="Budget" showValue defaultValue={90} error="Over the limit of 80." />
      <Slider label="Locked" showValue defaultValue={30} disabled helper="Set by your admin." />
    </div>
  ),
};

function Controlled(props: Partial<SliderProps>) {
  const [value, setValue] = useState(20);
  return (
    <div className="flex w-70 max-w-full flex-col items-start gap-4">
      <Slider label="Zoom" showValue {...props} value={value} onValueChange={setValue} />
      <Button onClick={() => setValue(80)}>Set to 80</Button>
    </div>
  );
}

export const Motion: Story = { render: () => <Controlled /> };

function FormDemo() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="flex w-70 max-w-full flex-col items-start gap-4"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <Slider label="Volume" name="volume" defaultValue={30} />
      <Slider label="Price" name="price" defaultValue={[10, 90]} />
      <Field label="Priority">
        <Slider name="priority" max={4} defaultValue={1} />
      </Field>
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

export const InLurtForm: Story = {
  render: () => (
    <Form
      className="flex w-70 max-w-full flex-col items-start gap-4"
      errors={{ seats: 'Your plan has 20 seats.' }}
    >
      <Slider label="Seats" name="seats" showValue defaultValue={30} />
    </Form>
  ),
};
