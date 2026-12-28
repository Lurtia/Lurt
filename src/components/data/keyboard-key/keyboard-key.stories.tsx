import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { KeyboardKey, type KeyboardKeySize } from './keyboard-key';

const sizes: KeyboardKeySize[] = ['sm', 'md'];

const meta = {
  title: 'Data/Keyboard key',
  component: KeyboardKey,
  args: { children: 'K', size: 'sm', pressed: false, accessibleLabel: '' },
  argTypes: { size: { control: 'inline-radio', options: sizes } },
} satisfies Meta<typeof KeyboardKey>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <section className="w-max max-w-full rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[minmax(0,100px)_repeat(2,minmax(0,86px))] items-center gap-y-7">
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

const names: Record<string, string> = { '⌘': 'Command', '⇧': 'Shift' };

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <div className="flex w-full max-w-80 flex-col gap-1 rounded-xl bg-surface-raised p-3 shadow-soft-4">
        {[
          ['Search', '⌘', 'K'],
          ['New project', '⌘', 'N'],
          ['Save', '⌘', 'S'],
          ['Command menu', '⇧', '⌘', 'P'],
        ].map(([name, ...keys], index) => (
          <div
            key={name}
            className={`flex h-10 items-center gap-1 rounded-lg ps-3 pe-2.5 text-body-md ${index === 0 ? 'bg-surface-hover' : ''}`}
          >
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {/* A shortcut keeps its order right to left. */}
            <span dir="ltr" className="flex gap-1">
              {keys.map((key) => (
                <KeyboardKey key={key} accessibleLabel={names[key]}>
                  {key}
                </KeyboardKey>
              ))}
            </span>
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 rounded-full bg-surface-raised p-3 text-body-sm text-text-muted shadow-soft-4">
        Press <KeyboardKey size="md">Esc</KeyboardKey> to close
      </p>
    </div>
  ),
};

/** Long labels, symbols, punctuation and a key with nothing on it. */
export const Content: Story = {
  render: () => (
    <div className="flex max-w-90 flex-col items-start gap-4 rounded-xl bg-surface p-6 text-body-sm text-text-muted">
      <p>
        Hold <KeyboardKey>Caps Lock</KeyboardKey> and press{' '}
        <KeyboardKey size="md">Page Down</KeyboardKey> to go on.
      </p>
      <div className="flex flex-wrap gap-1">
        {['[', ']', '<', '>', '(', ')', '{', '}', '/', '?'].map((key) => (
          <KeyboardKey key={key}>{key}</KeyboardKey>
        ))}
      </div>
      {/* Text, a symbol, an icon and nothing sit level in a sentence. */}
      <p data-testid="sentence">
        <KeyboardKey>K</KeyboardKey> or <KeyboardKey accessibleLabel="Command">⌘</KeyboardKey> or{' '}
        <KeyboardKey accessibleLabel="Arrow up">
          <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor">
            <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
          </svg>
        </KeyboardKey>{' '}
        or <KeyboardKey>{''}</KeyboardKey>
      </p>
      <KeyboardKey>A very long key name that does not fit on one line of a narrow box</KeyboardKey>
      <KeyboardKey size="md">Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung</KeyboardKey>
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
      // The key may come up in another window, which this one never hears of.
      const release = () => setPressed(false);
      window.addEventListener('keydown', press);
      window.addEventListener('keyup', press);
      window.addEventListener('blur', release);
      return () => {
        window.removeEventListener('keydown', press);
        window.removeEventListener('keyup', press);
        window.removeEventListener('blur', release);
      };
    }, []);
    return (
      <KeyboardKey size="md" pressed={pressed}>
        K
      </KeyboardKey>
    );
  },
};
