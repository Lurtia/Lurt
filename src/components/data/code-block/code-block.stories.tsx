import type { Meta, StoryObj } from '@storybook/react-vite';
import { Terminal } from 'lucide-react';

import { CodeBlock } from './code-block';

const component = `import { Button } from '@lurtia/lurt';

// Saves what is in the form.
export function Save({ count = 3 }: { count?: number }) {
  return <Button>Save {count} changes</Button>;
}`;

const tabs = [
  { value: 'pnpm', label: 'pnpm', code: 'pnpm add @lurtia/lurt' },
  { value: 'npm', label: 'npm', code: 'npm install @lurtia/lurt' },
  { value: 'yarn', label: 'yarn', code: 'yarn add @lurtia/lurt' },
  {
    value: 'config',
    label: 'Config',
    language: 'json',
    code: '{\n  "dependencies": {\n    "@lurtia/lurt": "^1.0.0",\n    "react": "^19.0.0"\n  }\n}',
  },
];

const meta = {
  title: 'Data/CodeBlock',
  component: CodeBlock,
  args: { code: component, language: 'tsx', title: 'save.tsx' },
  argTypes: {
    code: { control: 'text' },
    language: { control: 'text' },
    title: { control: 'text' },
    variant: { control: 'inline-radio', options: ['file', 'tabs', 'command'] },
    lineNumbers: { control: 'boolean' },
    copyable: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-140 max-w-full rounded-xl bg-bg p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Types: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <CodeBlock title="save.tsx" language="tsx" code={component} />
      <CodeBlock tabs={tabs} language="bash" />
      <CodeBlock variant="command" code="pnpm add @lurtia/lurt" />
      <CodeBlock title="Terminal" icon={<Terminal />} code="pnpm build" lineNumbers={false} />
      <CodeBlock language="css" code=".card {\n  padding: 8px;\n}" />
    </div>
  ),
};

export const Tabbed: Story = {
  render: () => (
    <div data-testid="block">
      <CodeBlock tabs={tabs} language="bash" />
      <p data-testid="below" className="pt-2 text-body-sm text-text-muted">
        What follows the block.
      </p>
    </div>
  ),
};

export const Diff: Story = {
  args: {
    title: 'change.diff',
    language: 'diff',
    code: '@@ -1,3 +1,3 @@\n const size = 8;\n-const gap = 4;\n+const gap = 6;',
  },
};

export const LongLines: Story = {
  args: {
    title: 'a-very-long-file-name-that-does-not-fit-beside-the-button.ts',
    language: 'ts',
    code: `export const message = 'A line much longer than the card, which scrolls sideways instead of wrapping, so the code keeps the shape it was written in.';`,
  },
};
