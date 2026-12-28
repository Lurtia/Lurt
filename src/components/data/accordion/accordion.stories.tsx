import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Switch } from '../../forms/switch/switch';
import { TextField } from '../../forms/text-field/text-field';
import { Accordion, AccordionItem, type AccordionVariant } from './accordion';

const variants: AccordionVariant[] = ['tiles', 'plain'];
const answer = 'You pay monthly per workspace. Change or cancel your plan at any time.';
const questions = [
  ['billing', 'How does billing work?', answer],
  ['team', 'Can I invite my team?', 'Yes. Invite people by email or share a link.'],
  ['dark', 'Is there a dark theme?', 'Yes, every component has one.'],
  ['export', 'Can I export my data?', 'Yes, as CSV or JSON from the workspace settings.'],
] as const;

const long =
  'Invoices are sent on the first day of each month to the address in your workspace settings, and every one of them stays there for as long as the workspace does.';
const word = 'Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung';

const items = questions.map(([value, title, text]) => (
  <AccordionItem key={value} value={value} title={title}>
    {text}
  </AccordionItem>
));

const meta = {
  title: 'Data/Accordion',
  component: Accordion,
  args: { variant: 'tiles', multiple: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    keepMounted: { control: 'boolean' },
  },
  render: (args) => (
    <Accordion {...args} className="w-90">
      {items}
    </Accordion>
  ),
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const states = ['default', 'hover', 'focus', 'disabled'] as const;

export const States: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] button"],
      focusVisible: ["[data-matrix='focus'] button"],
    },
  },
  render: () => (
    <section className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[60px_repeat(4,360px)] items-center gap-x-8 gap-y-12">
        <span />
        {states.map((state) => (
          <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
            {state}
          </span>
        ))}
        {(['No', 'Yes'] as const).map((open) => (
          <div key={open} className="contents">
            <span className="text-body-2xs text-text-muted">{open}</span>
            {states.map((state) => (
              <div key={state} data-matrix={state}>
                <Accordion defaultValue={open === 'Yes' ? ['billing'] : []}>
                  <AccordionItem
                    value="billing"
                    title="How does billing work?"
                    disabled={state === 'disabled'}
                  >
                    {answer}
                  </AccordionItem>
                </Accordion>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-12 rounded-xl bg-surface p-6">
      <div className="flex w-90 flex-col gap-3">
        <span className="text-body-sm-medium text-text-muted">Tiles</span>
        <Accordion defaultValue={['billing']}>{items}</Accordion>
      </div>
      <div className="flex w-100 flex-col gap-3">
        <span className="text-body-sm-medium text-text-muted">Plain</span>
        <Accordion variant="plain" defaultValue={['team']}>
          {items}
        </Accordion>
      </div>
    </div>
  ),
};

/** Items join and leave with their height, and an open answer eases to its new one. */
export const Motion: Story = {
  render: function Render(args) {
    const [second, setSecond] = useState(true);
    const [last, setLast] = useState(true);
    const [more, setMore] = useState(false);
    const [renamed, setRenamed] = useState(false);
    return (
      <div className="flex w-90 flex-col items-start gap-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSecond(!second)}>
            Toggle the second item
          </Button>
          <Button variant="secondary" onClick={() => setMore(!more)}>
            Toggle more text
          </Button>
          <Button variant="secondary" onClick={() => setLast(!last)}>
            Toggle the last item
          </Button>
          <Button variant="secondary" onClick={() => setRenamed(!renamed)}>
            Rename the first item
          </Button>
        </div>
        <Accordion {...args}>
          <AccordionItem
            key="billing"
            value="billing"
            title={renamed ? long : 'How does billing work?'}
          >
            <p>{answer}</p>
            {more && <p className="pt-3">{long}</p>}
          </AccordionItem>
          {second && items[1]}
          <AccordionItem key="nested" value="nested" title="Where else can I read more?">
            <Accordion variant="plain">
              <AccordionItem key="docs" value="docs" title="In the docs">
                Every component has a page of its own.
              </AccordionItem>
              <AccordionItem key="blog" value="blog" title="On the blog">
                Releases are written up there.
              </AccordionItem>
            </Accordion>
          </AccordionItem>
          {last && items[3]}
        </Accordion>
        <p className="text-body-md">Text under the accordion.</p>
      </div>
    );
  },
};

/** The parent holds the value, and the answer can close itself. */
export const Controlled: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<unknown[]>([]);
    return (
      <div className="flex w-90 flex-col items-start gap-4">
        <Accordion {...args} value={value} onValueChange={setValue}>
          <AccordionItem key="billing" value="billing" title="How does billing work?">
            <p className="pb-3">{answer}</p>
            <Button size="sm" variant="secondary" onClick={() => setValue([])}>
              Got it
            </Button>
          </AccordionItem>
          {items[1]}
        </Accordion>
        <Button variant="secondary" onClick={() => setValue(['team'])}>
          Open the second item
        </Button>
      </div>
    );
  },
};

/** An answer can remove its own question; focus moves on to the next one. */
export const Removable: Story = {
  render: function Render(args) {
    const [kept, setKept] = useState<string[]>(questions.map(([value]) => value));
    return (
      <Accordion {...args} className="w-90">
        {questions
          .filter(([value]) => kept.includes(value))
          .map(([value, title, text]) => (
            <AccordionItem key={value} value={value} title={title}>
              <p className="pb-3">{text}</p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setKept((current) => current.filter((other) => other !== value))}
              >
                Remove this question
              </Button>
            </AccordionItem>
          ))}
      </Accordion>
    );
  },
};

/** Settings in a form: the answers start with a control and can be locked. */
export const InForm: Story = {
  render: function Render(args) {
    const [locked, setLocked] = useState(false);
    return (
      <form className="flex w-90 flex-col items-start gap-4" onSubmit={(e) => e.preventDefault()}>
        <Accordion {...args} disabled={locked} multiple defaultValue={['mail']}>
          <AccordionItem key="mail" value="mail" title="Email">
            <div className="flex flex-col items-start gap-3">
              <Button size="sm" variant="secondary">
                Send a test email
              </Button>
              <Switch label="Weekly summary" />
            </div>
          </AccordionItem>
          <AccordionItem key="profile" value="profile" title="Profile">
            <TextField label="Display name" />
          </AccordionItem>
        </Accordion>
        <Button variant="secondary" onClick={() => setLocked(!locked)}>
          Lock the settings
        </Button>
      </form>
    );
  },
};

/** Long words wrap, long titles grow their row, and many items stay a list. */
export const LongContent: Story = {
  render: (args) => (
    <Accordion {...args} className="max-w-90" defaultValue={['word']}>
      <AccordionItem value="title" title={long}>
        {answer}
      </AccordionItem>
      <AccordionItem value="word" title={word}>
        {word} {long}
      </AccordionItem>
    </Accordion>
  ),
};

/** No items, one item, and an item without an answer. */
export const Empty: Story = {
  render: (args) => (
    <div className="flex w-full max-w-90 flex-col gap-4">
      <Accordion {...args} data-empty="">
        {[]}
      </Accordion>
      <Accordion {...args}>
        <AccordionItem value="one" title="The only item">
          {answer}
        </AccordionItem>
      </Accordion>
      <Accordion {...args} defaultValue={['none']}>
        <AccordionItem value="none" title="An item without an answer" />
      </Accordion>
    </div>
  ),
};
