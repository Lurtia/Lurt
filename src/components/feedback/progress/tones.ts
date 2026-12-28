/** The colour of the filled part. */
export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger';

export const progressBg: Record<ProgressTone, string> = {
  accent: 'bg-accent',
  success: 'bg-progress-success',
  warning: 'bg-progress-warning',
  danger: 'bg-progress-danger',
};

export const progressStroke: Record<ProgressTone, string> = {
  accent: 'stroke-accent',
  success: 'stroke-progress-success',
  warning: 'stroke-progress-warning',
  danger: 'stroke-progress-danger',
};
