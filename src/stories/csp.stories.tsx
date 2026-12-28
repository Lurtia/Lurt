// What a Content Security Policy sees: the components that add a <style>
// element, under CSPProvider, and the editor, which adds none. The browser test adds the policy.
import type { Meta, StoryObj } from '@storybook/react-vite';

import { ScrollArea } from '../components/data/scroll-area';
import { PasswordInput } from '../components/forms/password-input';
import { RichTextEditor } from '../components/forms/rich-text-editor';
import { Select } from '../components/forms/select';
import { CSPProvider } from '../lib/csp-provider';

interface Args {
  nonce: string;
  disableStyleElements: boolean;
}

const meta = {
  title: 'Foundations/CSP',
  tags: ['!autodocs'],
  args: { nonce: 'lurt', disableStyleElements: false },
  argTypes: { nonce: { control: 'text' }, disableStyleElements: { control: 'boolean' } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <CSPProvider {...args}>
      <div className="flex w-70 flex-col gap-4">
        <Select
          label="Region"
          placeholder="Choose"
          options={[
            { value: 'eu', label: 'Europe' },
            { value: 'us', label: 'America' },
          ]}
        />
        <PasswordInput label="Password" />
        <RichTextEditor label="Notes" defaultValue="Ship it on **Friday**." />
        <ScrollArea aria-label="Releases" className="h-30">
          {Array.from({ length: 12 }, (_, index) => (
            <p key={index} className="px-4 py-1 text-body-md">
              Release {index + 1}
            </p>
          ))}
        </ScrollArea>
      </div>
    </CSPProvider>
  ),
};
