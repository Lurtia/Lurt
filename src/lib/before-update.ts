'use client';

import { Component } from 'react';

/** Runs `take` after a render and before React touches the DOM, which no hook can. */
export class BeforeUpdate extends Component<{ take: () => void }> {
  override getSnapshotBeforeUpdate() {
    this.props.take();
    return null;
  }
  // React asks for it next to getSnapshotBeforeUpdate.
  override componentDidUpdate() {}
  override render() {
    return null;
  }
}
