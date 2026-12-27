import type { Meta, StoryObj } from '@storybook/react-vite';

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
          <TabsList aria-label={`${variant} ${state}`} className="bg-transparent p-0">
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
    <div className="flex w-max flex-col gap-5 rounded-xl bg-surface p-6">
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
