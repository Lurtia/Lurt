// @vitest-environment node
import { expect, it } from 'vitest';

import { widenOptional } from './widen-optional.mjs';

it('lets an optional property take undefined', () => {
  expect(
    widenOptional(`interface Props {
  /** Kept. */
  size?: 'sm' | 'md';
  onPick?: (value: string) => void;
  labels?: { close?: string };
  kind?: Multiple extends true ? string[] : string;
}`),
  ).toBe(`interface Props {
  /** Kept. */
  size?: 'sm' | 'md' | undefined;
  onPick?: ((value: string) => void) | undefined;
  labels?: { close?: string | undefined } | undefined;
  kind?: (Multiple extends true ? string[] : string) | undefined;
}`);
});

it('leaves what takes undefined already, and what is required', () => {
  const declarations = `type Props = {
  a?: string | undefined;
  b?: any;
  c?: unknown;
  d: string;
  e?(): void;
};`;
  expect(widenOptional(declarations)).toBe(declarations);
});
