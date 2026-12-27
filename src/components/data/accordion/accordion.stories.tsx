import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Accordion, AccordionItem, type AccordionVariant } from './accordion';

const variants: AccordionVariant[] = ['tiles', 'plain'];
const answer = 'You pay monthly per workspace. Change or cancel your plan at any time.';
const questions = [
  ['billing', 'How does billing work?', answer],
  ['team', 'Can I invite my team?', 'Yes. Invite people by email or share a link.'],
  ['dark', 'Is there a dark theme?', 'Yes, every component has one.'],
  ['export', 'Can I export my data?', 'Yes, as CSV or JSON from the workspace settings.'],
] as const;

const items = questions.map(([value, title, text]) => (
  <AccordionItem key={value} value={value} title={title}>
    {text}
  </AccordionItem>
));

const meta = {
  title: 'Data/Accordion',
  component: Accordion,
  args: { variant: 'tiles', multiple: false, disabled: false },
  argTypes: { variant: { control: 'inline-radio', options: variants } },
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

/** Items join and leave with their height. */
export const Motion: Story = {
  render: function Render() {
    const [shown, setShown] = useState(true);
    return (
      <div className="flex w-90 flex-col items-start gap-4">
        <Button variant="secondary" onClick={() => setShown(!shown)}>
          Toggle the second item
        </Button>
        <Accordion>{items.filter((_, index) => shown || index !== 1)}</Accordion>
      </div>
    );
  },
};
