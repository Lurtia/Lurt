'use client';

import { Component, type ReactNode, type RefObject } from 'react';

/** What a toast is transitioning, and so would lose. */
const moving = ['opacity', 'transform', 'translate'];

type Place = [element: HTMLElement, values: string[]];

interface KeepMovingProps {
  /** The box whose children are the toasts. */
  box: RefObject<HTMLElement | null>;
  /** The toasts, in the order they are drawn. */
  ids: string[];
  children: ReactNode;
}

/**
 * Adding an id again while it is still leaving puts it back in front, and React
 * gets there by moving the other toasts in the DOM. A moved element forgets where
 * it was and snaps to where it is going, so each is put back first and travels
 * from there. A class: only one can read the DOM before React changes it.
 */
export class KeepMoving extends Component<KeepMovingProps> {
  override getSnapshotBeforeUpdate({ ids }: KeepMovingProps): Place[] | null {
    const places = ids.map((id) => this.props.ids.indexOf(id)).filter((place) => place >= 0);
    if (places.every((place, index) => index === 0 || place > places[index - 1]!)) return null;

    return Array.from(this.props.box.current?.children ?? [], (element) => {
      const style = getComputedStyle(element);
      return [element as HTMLElement, moving.map((name) => style.getPropertyValue(name))];
    });
  }

  override componentDidUpdate(_props: unknown, _state: unknown, before: Place[] | null) {
    if (!before) return;
    for (const [element, values] of before) {
      element.style.transition = 'none';
      moving.forEach((name, index) => element.style.setProperty(name, values[index]!));
    }
    // Computes those styles, so that there is something to transition from.
    this.props.box.current?.parentElement?.getBoundingClientRect();
    for (const [element] of before) {
      for (const name of ['transition', ...moving]) element.style.removeProperty(name);
    }
  }

  override render() {
    return this.props.children;
  }
}
