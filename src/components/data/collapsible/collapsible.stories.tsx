import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDown, Star } from 'lucide-react';
import { useState } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Switch } from '../../forms/switch/switch';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  type CollapsibleTriggerVariant,
  type CollapsibleVariant,
} from './collapsible';

const variants: CollapsibleVariant[] = ['inline', 'tile', 'card'];
const triggerVariants: CollapsibleTriggerVariant[] = ['button', 'row'];

const details = [
  ['Region', 'Europe'],
  ['Plan', 'Team'],
  ['Renews', '1 June'],
] as const;

const long =
  'Invoices are sent on the first day of each month to the address in your workspace settings, and every one of them stays there for as long as the workspace does.';
const word = 'Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung';

/** The rows of the design. On a tile they are white, elsewhere tinted. */
function Details({ variant }: { variant: CollapsibleVariant }) {
  return (
    <dl className="flex flex-col gap-0.5">
      {details.map(([label, value]) => (
        <div
          key={label}
          className={cn(
            'flex min-h-11 items-center justify-between gap-3 rounded-[6px] py-1 ps-4 pe-3.5',
            variant === 'tile'
              ? 'bg-surface first:rounded-t-[16px] last:rounded-b-[16px]'
              : 'bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
          )}
        >
          <dt className="text-body-sm-medium">{label}</dt>
          <dd className="text-body-xs text-text-muted">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const meta = {
  title: 'Data/Collapsible',
  component: Collapsible,
  args: {
    title: 'Billing details',
    variant: 'inline',
    disabled: false,
    keepMounted: false,
    hiddenUntilFound: false,
  },
  argTypes: {
    title: { control: 'text' },
    variant: { control: 'inline-radio', options: variants },
    disabled: { control: 'boolean' },
    keepMounted: { control: 'boolean' },
    hiddenUntilFound: { control: 'boolean' },
  },
  render: (args) => (
    <Collapsible {...args} className="w-80">
      <Details variant={args.variant ?? 'inline'} />
    </Collapsible>
  ),
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** The Figma "Collapsible" set: every style, closed and open. */
export const Variants: Story = {
  render: () => (
    <section className="grid w-max grid-cols-[60px_repeat(3,320px)] items-center gap-x-10 gap-y-8 rounded-xl bg-surface p-6">
      <span />
      {variants.map((variant) => (
        <span key={variant} className="text-body-xs-semibold text-text-muted capitalize">
          {variant}
        </span>
      ))}
      {(['Closed', 'Open'] as const).map((state) => (
        <div key={state} className="contents">
          <span className="text-body-2xs text-text-muted">{state}</span>
          {variants.map((variant) => (
            <Collapsible
              key={variant}
              variant={variant}
              title="Billing details"
              defaultOpen={state === 'Open'}
            >
              <Details variant={variant} />
            </Collapsible>
          ))}
        </div>
      ))}
    </section>
  ),
};

const states = ['default', 'hover', 'pressed', 'focus', 'disabled'] as const;

/** The Figma "Collapsible trigger" set: both styles in every state. */
export const Triggers: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] button"],
      active: ["[data-matrix='pressed'] button"],
      focusVisible: ["[data-matrix='focus'] button"],
    },
  },
  render: () => (
    <section className="grid w-max grid-cols-[90px_repeat(5,320px)] items-center justify-items-start gap-x-8 gap-y-5 rounded-xl bg-surface p-6">
      <span />
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {triggerVariants.map((variant) =>
        [false, true].map((open) => (
          <div key={`${variant}-${open}`} className="contents">
            <span className="text-body-2xs text-text-muted capitalize">
              {variant} · {open ? 'open' : 'closed'}
            </span>
            {states.map((state) => (
              <div key={state} data-matrix={state} className="w-full">
                <Collapsible open={open} disabled={state === 'disabled'}>
                  <CollapsibleTrigger variant={variant}>Show details</CollapsibleTrigger>
                  {/* Empty, so that the matrix shows triggers alone. */}
                  <CollapsiblePanel />
                </Collapsible>
              </div>
            ))}
          </div>
        )),
      )}
    </section>
  ),
};

const repositories = [
  ['lurt/react', 'Component library', '1.2k'],
  ['lurt/icons', 'Icon set', '340'],
  ['lurt/tokens', 'Design tokens', '98'],
] as const;

const questions = [
  [
    'Can I cancel any time?',
    'Yes. Your plan stays active until the end of the month you paid for, and nothing is deleted.',
  ],
  ['What happens to my files?', 'They stay yours. You can export them at any time.'],
  ['Do you offer discounts?', 'Yes, for schools and for open source projects.'],
] as const;

const panel = 'rounded-xl bg-surface-raised shadow-elevation-1';

/** The three examples of the Figma page. */
export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-8 rounded-xl bg-surface p-6">
      <Collapsible defaultOpen className={cn(panel, 'w-90 p-2')}>
        <div className="flex items-center justify-between gap-3 ps-3 pt-2 pe-2">
          <span className="text-body-md-semibold">Anna starred 3 repositories</span>
          <CollapsibleTrigger
            render={<IconButton variant="ghost" aria-label="Show repositories" className="group" />}
          >
            <ChevronDown className="motion-state group-data-panel-open:rotate-180" />
          </CollapsibleTrigger>
        </div>
        <CollapsiblePanel className="pt-2">
          <ul className="flex flex-col gap-0.5">
            {repositories.map(([name, about, stars]) => (
              <li
                key={name}
                className="flex min-h-14 items-center justify-between gap-3 rounded-[6px] bg-row px-4 py-2 first:rounded-t-[16px] last:rounded-b-[16px]"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-body-sm-medium">{name}</span>
                  <span className="text-body-xs text-text-muted">{about}</span>
                </span>
                <span className="flex items-center gap-1 text-body-xs text-text-muted">
                  <Star aria-hidden className="size-3.5" />
                  <span className="sr-only">Stars: </span>
                  {stars}
                </span>
              </li>
            ))}
          </ul>
        </CollapsiblePanel>
      </Collapsible>

      <form
        className={cn(panel, 'flex w-90 flex-col items-start gap-4 p-6')}
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-1">
          <h4 className="text-heading-h4">Notifications</h4>
          <p className="text-body-sm text-text-muted">We email you about mentions.</p>
        </div>
        <Switch name="mentions" label="Email me about mentions" defaultChecked />
        <Collapsible defaultOpen>
          <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>
          {/* Kept in the page, so the form sends these while they are closed. */}
          <CollapsiblePanel
            keepMounted
            className="mt-4 flex flex-col items-start gap-3 rounded-[16px] bg-row p-4"
          >
            <Switch name="digest" label="Weekly digest" defaultChecked />
            <Switch name="news" label="Product news" />
            <Switch name="hours" label="Only during work hours" />
          </CollapsiblePanel>
        </Collapsible>
        <Button type="submit" size="md" className="w-full">
          Save
        </Button>
      </form>

      <div className={cn(panel, 'flex w-92 flex-col gap-2 p-6')}>
        <h4 className="text-heading-h4">Before you upgrade</h4>
        {questions.map(([question, answer], index) => (
          <Collapsible key={question} defaultOpen={index === 0}>
            <CollapsibleTrigger variant="row">{question}</CollapsibleTrigger>
            <CollapsiblePanel className="px-4.5 py-2 text-body-sm text-text-muted">
              {answer}
            </CollapsiblePanel>
          </Collapsible>
        ))}
      </div>
    </div>
  ),
};

/** Content eases to its new height, and what is under the component moves with it. */
export const Motion: Story = {
  render: function Render(args) {
    const [more, setMore] = useState(false);
    const variant = args.variant ?? 'inline';
    return (
      <div className="flex w-80 flex-col items-start gap-4">
        <Button variant="secondary" onClick={() => setMore(!more)}>
          Toggle more text
        </Button>
        <Collapsible {...args}>
          <Details variant={variant} />
          {more && <p className="px-2 pt-3 text-body-md">{long}</p>}
        </Collapsible>
        {triggerVariants.map((trigger) => (
          <Collapsible key={trigger}>
            <CollapsibleTrigger variant={trigger}>Show {trigger} details</CollapsibleTrigger>
            <CollapsiblePanel className="pt-2 text-body-md">
              <p>{long}</p>
              <Collapsible>
                <CollapsibleTrigger>Read more in {trigger}</CollapsibleTrigger>
                <CollapsiblePanel className="pt-2">{long}</CollapsiblePanel>
              </Collapsible>
            </CollapsiblePanel>
          </Collapsible>
        ))}
        <p className="text-body-md">Text under the collapsibles.</p>
      </div>
    );
  },
};

/** The parent holds the state, and the content can close itself. */
export const Controlled: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex w-80 flex-col items-start gap-4">
        <Collapsible {...args} open={open} onOpenChange={setOpen}>
          <div className="flex flex-col items-start gap-3 pt-1">
            <p className="text-body-md">{long}</p>
            <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Got it
            </Button>
          </div>
        </Collapsible>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open from outside
        </Button>
      </div>
    );
  },
};

/** Long titles and labels wrap, and so does a word longer than the line. */
export const LongContent: Story = {
  render: (args) => (
    <div className="flex w-full max-w-80 flex-col items-start gap-4">
      {variants.map((variant) => (
        <Collapsible
          key={variant}
          {...args}
          variant={variant}
          title={variant === 'tile' ? word : long}
          defaultOpen
        >
          <p className="p-2 text-body-md">
            {word} {long}
          </p>
        </Collapsible>
      ))}
      {triggerVariants.map((variant) => (
        <Collapsible key={variant} defaultOpen>
          <CollapsibleTrigger variant={variant}>
            {variant === 'button' ? long : word}
          </CollapsibleTrigger>
          <CollapsiblePanel className="pt-2 text-body-md">{word}</CollapsiblePanel>
        </Collapsible>
      ))}
    </div>
  ),
};

/** A header with nothing under it, and a title that is one letter. */
export const Empty: Story = {
  render: (args) => (
    <div className="flex w-80 flex-col gap-4">
      {variants.map((variant) => (
        <Collapsible key={variant} {...args} variant={variant} title={`Empty ${variant}`} />
      ))}
      <Collapsible {...args} title="A">
        B
      </Collapsible>
    </div>
  ),
};
