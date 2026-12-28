import { Form } from '@base-ui/react/form';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';

import { Avatar } from '../../data/avatar';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { CheckboxGroup, type CheckboxGroupLayout, type CheckboxGroupProps } from './checkbox-group';
import { CheckboxTile } from './checkbox-tile';

const layouts = ['vertical', 'horizontal', 'tiles', 'nested'] as const;
const states = ['default', 'invalid', 'disabled'] as const;
const channels = [
  { value: 'email', label: 'Email', description: 'A summary every morning.' },
  { value: 'push', label: 'Push', description: 'Only for mentions.' },
  { value: 'sms', label: 'SMS', description: 'Urgent alerts only.' },
];
const allChannels = channels.map((channel) => channel.value);

/** The options of one layout, as on the design page. */
function options(layout: CheckboxGroupLayout) {
  if (layout === 'tiles') {
    return channels.map((channel) => <CheckboxTile key={channel.value} {...channel} />);
  }
  const boxes = channels.map((channel) => (
    <Checkbox key={channel.value} size="md" value={channel.value} label={channel.label} />
  ));
  return layout === 'nested'
    ? [<Checkbox key="all" parent size="md" label="All channels" />, ...boxes]
    : boxes;
}

function Notifications({
  layout = 'vertical',
  ...props
}: CheckboxGroupProps & { layout?: CheckboxGroupLayout }) {
  return (
    <CheckboxGroup
      label="Notifications"
      description="Choose where we reach you."
      allValues={layout === 'nested' ? allChannels : undefined}
      layout={layout}
      {...props}
    >
      {options(layout)}
    </CheckboxGroup>
  );
}

const meta = {
  title: 'Forms/CheckboxGroup',
  component: CheckboxGroup,
  args: {
    label: 'Notifications',
    description: 'Choose where we reach you.',
    layout: 'vertical',
    defaultValue: ['email'],
  },
  argTypes: {
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    layout: { control: 'inline-radio', options: layouts },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof CheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-80 max-w-full rounded-xl bg-surface p-6">
      <Notifications key={args.layout} {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[80px_repeat(3,320px)] items-center gap-x-10 gap-y-10 rounded-xl bg-surface p-6">
      <span />
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {layouts.map((layout) => [
        <span key={layout} className="text-body-2xs text-text-muted capitalize">
          {layout}
        </span>,
        ...states.map((state) => {
          const on = layout === 'tiles' ? ['email'] : ['email', 'sms'];
          return (
            <Notifications
              key={`${layout}-${state}`}
              layout={layout}
              defaultValue={state === 'invalid' ? [] : layout === 'nested' ? ['email'] : on}
              error={state === 'invalid' ? 'Pick at least one channel.' : undefined}
              disabled={state === 'disabled'}
            />
          );
        }),
      ])}
    </div>
  ),
};

const tileStates = ['default', 'hover', 'focus', 'disabled'] as const;

/** The tile of the design page, with the focus ring of its box. */
export const Tiles: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] > *"],
      focusVisible: ["[data-state-cell='focus'] [role='checkbox']"],
    },
  },
  render: () => (
    <div className="grid w-max grid-cols-[60px_repeat(4,320px)] items-center gap-x-10 gap-y-6 rounded-xl bg-surface p-6">
      <span />
      {tileStates.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {['off', 'on'].map((value) => [
        <span key={value} className="text-body-2xs text-text-muted capitalize">
          {value}
        </span>,
        ...tileStates.map((state) => (
          <div key={`${value}-${state}`} data-state-cell={state}>
            <CheckboxTile
              label="Email updates"
              description="A summary every morning."
              defaultChecked={value === 'on'}
              disabled={state === 'disabled'}
            />
          </div>
        )),
      ])}
    </div>
  ),
};

function Card({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="flex w-100 max-w-full flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-elevation-1">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-heading-h5">{title}</h3>
        <p className="text-body-sm text-text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

const addOns = [
  {
    value: 'support',
    price: 12,
    label: 'Priority support',
    description: 'Replies within four hours.',
  },
  { value: 'audit', price: 8, label: 'Audit log', description: 'Who changed what, for 90 days.' },
  { value: 'domain', price: 4, label: 'Custom domain', description: 'Use your own address.' },
];

const people = [
  ['anna', 'Anna Kowalska'],
  ['marek', 'Marek Nowak'],
  ['julia', 'Julia Sikora'],
  ['piotr', 'Piotr Wilk'],
] as const;

export const Examples: Story = {
  render: function Examples() {
    const [picked, setPicked] = useState(['support', 'audit']);
    const total = addOns
      .filter((addOn) => picked.includes(addOn.value))
      .reduce((sum, addOn) => sum + addOn.price, 0);
    return (
      <div className="flex flex-wrap items-start gap-8">
        <Card title="Add-ons" text="Billed with your plan each month.">
          <CheckboxGroup
            aria-label="Add-ons"
            layout="tiles"
            value={picked}
            onValueChange={setPicked}
          >
            {addOns.map(({ price, ...addOn }) => (
              <CheckboxTile key={addOn.value} {...addOn} meta={`$${price}`} />
            ))}
          </CheckboxGroup>
          <p className="flex items-center justify-between">
            <span className="text-body-md text-text-muted">Total</span>
            <span className="text-heading-h5">${total} / month</span>
          </p>
          <Button className="w-full">Update plan</Button>
        </Card>
        <Card title="Share with the team" text="Pick who can open this project.">
          <CheckboxGroup
            aria-label="Share with"
            layout="nested"
            allValues={people.map(([value]) => value)}
            defaultValue={['anna', 'marek']}
          >
            <Checkbox parent size="md" label="Everyone in Design" />
            {people.map(([value, name]) => (
              // Indented by the group; the row takes what is left of the width.
              <div key={value} className="flex items-center gap-3 self-stretch">
                <Checkbox size="md" value={value} label={name} className="flex-1" />
                <Avatar size="sm" alt="" initials={name.replace(/[^A-Z]/g, '')} color="blue" />
              </div>
            ))}
          </CheckboxGroup>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost">
              Cancel
            </Button>
            <Button size="sm">Share</Button>
          </div>
        </Card>
        <Card title="Dietary needs" text="For the team offsite in May.">
          <CheckboxGroup
            label="Meals"
            description="Pick all that apply."
            layout="horizontal"
            defaultValue={['vegetarian', 'gluten']}
          >
            <Checkbox size="md" value="vegetarian" label="Vegetarian" />
            <Checkbox size="md" value="vegan" label="Vegan" />
            <Checkbox size="md" value="gluten" label="Gluten free" />
          </CheckboxGroup>
          <CheckboxGroup label="Days you attend" error="Pick at least one day.">
            <Checkbox size="md" value="thu" label="Thursday" />
            <Checkbox size="md" value="fri" label="Friday" />
            <Checkbox size="md" value="sat" label="Saturday" />
          </CheckboxGroup>
          <Button className="w-full">Send answers</Button>
        </Card>
      </div>
    );
  },
};

export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-80 flex-col gap-8">
      <CheckboxGroup
        label="Which of the notifications about your projects would you like to receive by email?"
        description="Donaudampfschifffahrtsgesellschaftskapitaensmuetzenbandhalterung"
        error="Pick at least one of them, or turn the notifications of this project off instead."
        layout="horizontal"
      >
        <Checkbox value="a" label="Every comment on everything that I follow in every project" />
        <Checkbox value="b" label="Donaudampfschifffahrtsgesellschaftskapitaensmuetze" />
      </CheckboxGroup>
      <CheckboxGroup aria-label="Plans" layout="tiles">
        <CheckboxTile
          value="a"
          label="A plan with a name that does not fit on one line of a narrow tile"
          description="https://example.com/hooks/0123456789012345678901234567890123456789"
          meta="$1,000,000 a month"
        />
        <CheckboxTile value="b" label="Label only" meta="Free" />
      </CheckboxGroup>
      <CheckboxGroup label="No options yet" />
    </div>
  ),
};

/** The buttons change the group from outside. */
export const Motion: Story = {
  render: function Motion() {
    const [value, setValue] = useState<string[]>([]);
    const [error, setError] = useState<string | undefined>();
    const [disabled, setDisabled] = useState(false);
    const [long, setLong] = useState(false);
    const [described, setDescribed] = useState(true);
    const [meta, setMeta] = useState<string | undefined>('Free');
    return (
      <div className="flex w-80 max-w-full flex-col items-start gap-6">
        <CheckboxGroup
          label="Channels"
          description={
            described
              ? long
                ? 'Choose where we reach you, and how often, on every one of your devices.'
                : 'Choose where we reach you.'
              : undefined
          }
          layout="tiles"
          error={error}
          disabled={disabled}
          value={value}
          onValueChange={setValue}
        >
          {channels.map((channel) => (
            <CheckboxTile key={channel.value} {...channel} meta={meta} />
          ))}
        </CheckboxGroup>
        <p data-below className="text-body-xs text-text-muted">
          Below the group
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['Pick all', () => setValue(allChannels)],
              ['Pick none', () => setValue([])],
              ['Show error', () => setError('Pick at least one channel.')],
              [
                'Longer error',
                () => setError('Pick at least one channel, so that we can reach you.'),
              ],
              ['Clear error', () => setError(undefined)],
              ['Toggle disabled', () => setDisabled(!disabled)],
              ['Toggle long description', () => setLong(!long)],
              ['Toggle description', () => setDescribed(!described)],
              ['Change meta', () => setMeta(meta === 'Free' ? '$12 a month' : 'Free')],
              ['Toggle meta', () => setMeta(meta ? undefined : 'Free')],
            ] as const
          ).map(([name, onClick]) => (
            <Button key={name} size="sm" variant="soft" onClick={onClick}>
              {name}
            </Button>
          ))}
        </div>
      </div>
    );
  },
};

/** A Base UI `Form`: a required box, a reset and errors from the server. */
export const InForm: Story = {
  render: function InForm() {
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [sent, setSent] = useState('');
    return (
      <Form
        className="flex w-80 max-w-full flex-col items-start gap-4"
        errors={errors}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new URLSearchParams(new FormData(event.currentTarget) as never);
          setSent(data.toString());
          setErrors(data.has('days') ? {} : { days: 'Pick at least one day.' });
        }}
        onReset={() => {
          setSent('');
          setErrors({});
        }}
      >
        <CheckboxGroup label="Days you attend" name="days">
          <Checkbox size="md" value="thu" label="Thursday" />
          <Checkbox size="md" value="fri" label="Friday" />
        </CheckboxGroup>
        <CheckboxGroup aria-label="Terms" name="terms">
          <Checkbox size="md" value="yes" label="I accept the terms" required />
        </CheckboxGroup>
        <div className="flex gap-2">
          <Button size="sm" type="submit">
            Send
          </Button>
          <Button size="sm" type="reset" variant="soft">
            Reset
          </Button>
        </div>
        <output className="text-body-xs text-text-muted">{sent}</output>
      </Form>
    );
  },
};
