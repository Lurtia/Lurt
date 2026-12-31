import { render, within } from '@testing-library/react';
import type { ReactElement } from 'react';

/** Renders into a shadow root, where the document knows only the host of what has the focus. */
export function renderInShadow(ui: ReactElement) {
  const host = document.body.appendChild(document.createElement('div'));
  const container = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
  const view = render(ui, { container });
  return { ...view, ...within(container) };
}
