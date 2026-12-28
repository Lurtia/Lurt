import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { FigmaMatrix } from '../story-matrix';
import { Tab, Tabs, TabsList, TabsPanel, type TabsVariant } from './tabs';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  args: { variant: 'underline', defaultValue: 'Overview' },
  argTypes: { variant: { control: 'inline-radio', options: ['underline', 'pill'] } },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

const names = ['Overview', 'Activity', 'Members', 'Billing'];

export const Playground: Story = {
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Project">
        {names.map((name) => (
          <Tab key={name} value={name} disabled={name === 'Billing'}>
            {name}
          </Tab>
        ))}
      </TabsList>
      {names.map((name) => (
        <TabsPanel key={name} value={name} className="text-text-muted">
          The {name.toLowerCase()} panel.
        </TabsPanel>
      ))}
    </Tabs>
  ),
};

export const AllStates: Story = {
  parameters: { pseudo: { hover: ["[data-matrix='hover'] [role='tab']"] } },
  render: () => (
    <FigmaMatrix
      title="Tab"
      columns={['Default', 'Hover', 'Active', 'Disabled']}
      rows={['underline', 'pill'] satisfies TabsVariant[]}
      render={(variant, state) => (
        <Tabs variant={variant} value={state === 'Active' ? 'tab' : 'none'}>
          {/* The Figma matrix shows the tab alone, without the list's track. */}
          <TabsList aria-label={`${variant} ${state}`} className="m-0 bg-transparent p-0">
            <Tab value="tab" disabled={state === 'Disabled'}>
              Tab
            </Tab>
          </TabsList>
        </Tabs>
      )}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-fit max-w-full flex-col gap-5 rounded-xl bg-surface p-6">
      {(['underline', 'pill'] as const).map((variant) => (
        <Tabs key={variant} variant={variant} defaultValue="Overview">
          <TabsList aria-label={variant}>
            {names.map((name) => (
              <Tab key={name} value={name} disabled={name === 'Billing'}>
                {name}
              </Tab>
            ))}
          </TabsList>
        </Tabs>
      ))}
    </div>
  ),
};

/** The height follows the panel, so what comes after the tabs slides instead of jumping. */
export const PanelHeights: Story = {
  render: () => (
    <div className="flex w-96 max-w-full flex-col gap-4 rounded-xl bg-surface p-6">
      <Tabs defaultValue="Short">
        <TabsList aria-label="Panel length">
          <Tab value="Short">Short</Tab>
          <Tab value="Long">Long</Tab>
        </TabsList>
        <TabsPanel value="Short" className="text-text-muted">
          One line.
        </TabsPanel>
        <TabsPanel value="Long" className="text-text-muted">
          {[1, 2, 3, 4, 5, 6].map((line) => (
            <p key={line} className="py-1">
              Line {line} of a longer panel.
            </p>
          ))}
        </TabsPanel>
      </Tabs>
      <p className="text-label-md">Below the tabs</p>
    </div>
  ),
};

function Rows() {
  const [count, setCount] = useState(1);
  return (
    <div className="flex flex-col items-start gap-1">
      {Array.from({ length: count }, (_, index) => (
        <p key={index}>Row {index + 1}</p>
      ))}
      <button type="button" className="underline" onClick={() => setCount(count + 4)}>
        More rows
      </button>
      <button type="button" className="underline" onClick={() => setCount(1)}>
        Fewer rows
      </button>
    </div>
  );
}

const report = (
  <>
    <TabsPanel value="Rows">
      <Rows />
    </TabsPanel>
    <TabsPanel value="About">About this report.</TabsPanel>
  </>
);

/** The height eases when what a panel holds changes, with a card around the panels too. */
export const ChangingContent: Story = {
  render: () => (
    <div className="flex w-96 max-w-full flex-col gap-8">
      {[false, true].map((card) => (
        <div key={String(card)} data-testid={card ? 'in-card' : 'plain'}>
          <Tabs defaultValue="Rows">
            <TabsList aria-label={card ? 'Report in a card' : 'Report'}>
              <Tab value="Rows">Rows</Tab>
              <Tab value="About">About</Tab>
            </TabsList>
            {card ? <div className="w-full rounded-xl bg-surface p-6">{report}</div> : report}
          </Tabs>
          <p className="pt-4 text-label-md">Below the tabs</p>
        </div>
      ))}
    </div>
  ),
};

function ArrangedTabs() {
  const [files, setFiles] = useState(['One', 'Two', 'Three']);
  const [value, setValue] = useState('One');
  return (
    <div className="flex flex-col items-start gap-4">
      <Tabs value={value} onValueChange={(next) => setValue(String(next))}>
        <TabsList aria-label="Arranged">
          {files.map((name) => (
            <Tab key={name} value={name}>
              {name}
            </Tab>
          ))}
        </TabsList>
      </Tabs>
      <button type="button" className="underline" onClick={() => setFiles([...files].reverse())}>
        Reverse the order
      </button>
      <button type="button" className="underline" onClick={() => setValue(value ? '' : 'Two')}>
        {value ? 'Clear the selection' : 'Select two'}
      </button>
    </div>
  );
}

/** Tabs put in another order slide, and the indicator fades when nothing is selected. */
export const Arranged: Story = { render: () => <ArrangedTabs /> };

/** A list that does not fit scrolls inside itself, and the selected tab comes into view. */
export const LongList: Story = {
  args: { defaultValue: 'Integrations' },
  render: (args) => (
    <Tabs {...args} className="max-w-72 rounded-xl bg-surface p-4">
      <TabsList aria-label="Settings">
        {[...names, 'Notifications', 'Integrations', 'Security'].map((name) => (
          <Tab key={name} value={name}>
            {name}
          </Tab>
        ))}
      </TabsList>
      {[...names, 'Notifications', 'Integrations', 'Security'].map((name) => (
        <TabsPanel key={name} value={name} className="text-text-muted">
          The {name.toLowerCase()} panel.
        </TabsPanel>
      ))}
    </Tabs>
  ),
};

/** A long label, a word with no break, an empty panel and a single tab. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-72 max-w-full flex-col gap-6">
      <Tabs defaultValue="long">
        <TabsList aria-label="Long content">
          <Tab value="long">A label far too long to fit in the space there is for it</Tab>
          <Tab value="empty">Empty</Tab>
        </TabsList>
        <TabsPanel value="long">
          Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung
        </TabsPanel>
        <TabsPanel value="empty" />
      </Tabs>
      <Tabs variant="pill" defaultValue="only">
        <TabsList aria-label="One tab">
          <Tab value="only">Only</Tab>
        </TabsList>
        <TabsPanel value="only">The only panel.</TabsPanel>
      </Tabs>
    </div>
  ),
};

function ClosableTabs({ variant = 'pill' }: { variant?: TabsVariant }) {
  const [open, setOpen] = useState(['One', 'Two', 'Three']);
  const [value, setValue] = useState('Two');
  const close = (name: string) => {
    const rest = open.filter((other) => other !== name);
    setOpen(rest);
    if (value === name) setValue(rest[Math.min(open.indexOf(name), rest.length - 1)] ?? '');
  };
  const add = () => {
    const name = ['One', 'Two', 'Three', 'Four', 'Five'].find((other) => !open.includes(other));
    if (!name) return;
    setOpen([...open, name]);
    setValue(name);
  };
  return (
    <div className="flex flex-col items-start gap-4">
      <Tabs variant={variant} value={value} onValueChange={(next) => setValue(String(next))}>
        <TabsList aria-label="Files">
          {open.map((name) => (
            <Tab
              key={name}
              value={name}
              data-testid={`tab-${name}`}
              onKeyDown={(event) => {
                if (event.key === 'Delete') close(name);
              }}
            >
              {name}
            </Tab>
          ))}
        </TabsList>
        {open.map((name) => (
          <TabsPanel key={name} value={name} data-testid={`panel-${name}`}>
            <button type="button" className="underline" onClick={() => close(name)}>
              Close {name.toLowerCase()}
            </button>
          </TabsPanel>
        ))}
      </Tabs>
      <button type="button" className="text-label-sm underline" onClick={add}>
        Add tab
      </button>
    </div>
  );
}

/** Delete on a tab, or the button in its panel, closes it. Closed tabs fold away. */
export const Closable: Story = {
  render: (args) => <ClosableTabs variant={args.variant ?? 'pill'} />,
  args: { variant: 'pill' },
};

/** Tabs inside a panel keep their own selection and height. */
export const Nested: Story = {
  render: () => (
    <Tabs defaultValue="Outer" className="w-96">
      <TabsList aria-label="Outer">
        <Tab value="Outer">Outer</Tab>
        <Tab value="Other">Other</Tab>
      </TabsList>
      <TabsPanel value="Outer">
        <Tabs variant="pill" defaultValue="First">
          <TabsList aria-label="Inner">
            <Tab value="First">First</Tab>
            <Tab value="Second">Second</Tab>
          </TabsList>
          <TabsPanel value="First">The first inner panel.</TabsPanel>
          <TabsPanel value="Second">The second inner panel.</TabsPanel>
        </Tabs>
      </TabsPanel>
      <TabsPanel value="Other">The other panel.</TabsPanel>
    </Tabs>
  ),
};
