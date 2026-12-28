import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { foldRows } from './fold-rows';

// jsdom has no layout and no Web Animations: a stand-in that ends when told to.
let finish: () => void;
const animate = vi.fn((_keyframes: Keyframe[]) => ({
  finished: new Promise<void>((resolve) => {
    finish = resolve;
  }),
}));

beforeEach(() => {
  animate.mockClear();
  Element.prototype.animate = animate as unknown as Element['animate'];
});

afterEach(() => {
  delete (Element.prototype as Partial<Element>).animate;
  document.body.replaceChildren();
});

function menu() {
  const root = document.createElement('div');
  root.innerHTML =
    '<div role="menuitem" id="one" tabindex="0"><span>One</span></div>' +
    '<div role="menuitem" id="two" tabindex="-1">Two</div>';
  document.body.append(root);
  const onChange = vi.fn();
  const stop = foldRows(root, onChange);
  return { root, onChange, stop };
}

/** The observer reports in a microtask. */
const seen = () => Promise.resolve();

describe('foldRows', () => {
  it('stands a silent copy in for a row that leaves, until it has folded', async () => {
    const { root, onChange } = menu();
    root.querySelector('#one')!.remove();
    await seen();

    expect(onChange).toHaveBeenCalledOnce();
    const ghost = root.firstElementChild as HTMLElement;
    expect(ghost).toHaveTextContent('One');
    expect(ghost).toHaveAttribute('aria-hidden', 'true');
    expect(ghost.inert).toBe(true);
    for (const name of ['id', 'role', 'tabindex']) expect(ghost).not.toHaveAttribute(name);
    expect(animate).toHaveBeenCalledOnce();

    finish();
    await vi.waitFor(() => expect(root.children).toHaveLength(1));
    // Removing the copy is not another row leaving.
    expect(animate).toHaveBeenCalledOnce();
  });

  it('unfolds a row that joins, but not one that moves or what is inside an item', async () => {
    const { root, onChange } = menu();
    const [one, two] = [...root.children];
    root.insertBefore(two!, one!);
    one!.firstElementChild!.append(document.createElement('svg'));
    const guard = document.createElement('span');
    guard.setAttribute('data-base-ui-focus-guard', '');
    root.append(guard);
    await seen();
    expect(animate).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    const three = document.createElement('div');
    root.append(three);
    await seen();
    expect(animate).toHaveBeenCalledOnce();
    expect(animate.mock.contexts[0]).toBe(three);
  });

  it('keeps the order of rows that leave together, and stops when told to', async () => {
    const { root, stop } = menu();
    root.replaceChildren();
    await seen();
    expect([...root.children].map((child) => child.textContent)).toEqual(['One', 'Two']);

    stop();
    root.append(document.createElement('div'));
    await seen();
    expect(animate).toHaveBeenCalledTimes(2);
  });
});
