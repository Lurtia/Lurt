'use client';

import type { TimeLabels } from './labels';
import type { TimeFormat } from './time-format';
import type { TimeLimits } from './time';

/** What the three types of panel are given. */
export interface PanelProps {
  /** Minutes since midnight. */
  value: number | null;
  onChange: (minutes: number | null) => void;
  /** Enter, or a slot that was clicked: a popup closes. */
  onCommit: (() => void) | undefined;
  limits: TimeLimits;
  step: number;
  format: TimeFormat;
  labels: TimeLabels;
  disabled: boolean;
  readOnly: boolean;
}
