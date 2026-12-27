import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { KeyboardKey, type KeyboardKeySize } from './keyboard-key';

const sizes: KeyboardKeySize[] = ['sm', 'md'];

const meta = {
  title: 'Data/Keyboard key',
  component: KeyboardKey,
  args: { children: 'K', size: 'sm', pressed: false },
  argTypes: { size: { control: 'inline-radio', options: sizes } },
} satisfies Meta<typeof KeyboardKey>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <section className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[100px_repeat(2,86px)] items-center gap-y-7">
        <span />
        <span className="text-body-xs-semibold text-text-muted">Default</span>
        <span className="text-body-xs-semibold text-text-muted">Pressed</span>
        {sizes.map((size) => (
          <div key={size} className="contents">
            <span className="text-body-2xs text-text-muted uppercase">{size}</span>
            <div>
              <KeyboardKey size={size}>K</KeyboardKey>
            </div>
            <div>
              <KeyboardKey size={size} pressed>
                K
              </KeyboardKey>
            </div>
          </div>
        ))}
      </div>
    </section>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <div className="flex w-80 flex-col gap-1 rounded-xl bg-surface-raised p-3 shadow-soft-4">
        {[
          ['Search', '⌘', 'K'],
          ['New project', '⌘', 'N'],
          ['Save', '⌘', 'S'],
          ['Command menu', '⇧', '⌘', 'P'],
        ].map(([name, ...keys], index) => (
          <div
            key={name}
            className={`flex h-10 items-center gap-1 rounded-lg pr-2.5 pl-3 text-body-md ${index === 0 ? 'bg-surface-hover' : ''}`}
          >
            <span className="flex-1">{name}</span>
            {keys.map((key) => (
              <KeyboardKey key={key}>{key}</KeyboardKey>
            ))}
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 rounded-full bg-surface-raised p-3 text-body-sm text-text-muted shadow-soft-4">
        Press <KeyboardKey size="md">Esc</KeyboardKey> to close
      </p>
    </div>
  ),
};

/** Hold K on your keyboard. */
export const Live: Story = {
  render: function Render() {
    const [pressed, setPressed] = useState(false);
    useEffect(() => {
      const press = (event: KeyboardEvent) => {
        if (event.key.toLowerCase() === 'k') setPressed(event.type === 'keydown');
      };
      window.addEventListener('keydown', press);
      window.addEventListener('keyup', press);
      return () => {
        window.removeEventListener('keydown', press);
        window.removeEventListener('keyup', press);
      };
    }, []);
    return (
      <KeyboardKey size="md" pressed={pressed}>
        K
      </KeyboardKey>
    );
  },
};
