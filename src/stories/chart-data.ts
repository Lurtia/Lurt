import type { ChartDatum } from '../components/data/chart/types';

const long = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const month = (index: number, values: ChartDatum['values']): ChartDatum => ({
  label: long[index]!.slice(0, 3),
  title: long[index]!,
  values,
});

export const revenue = [28, 34, 31, 42, 39, 48].map((value, index) =>
  month(index + 6, { revenue: value }),
);

const thisYear = [220, 260, 310, 300, 420, 480, 470, 560, 640, 700, 820, 910];
const lastYear = [180, 200, 190, 240, 280, 300, 340, 330, 390, 420, 450, 520];

export const signUps = thisYear.map((value, index) =>
  month(index, { now: value, before: lastYear[index]! }),
);

export const signUpSeries = [
  { key: 'now', label: '2026' },
  { key: 'before', label: '2025' },
];

/** Ten days of a cycle of 30 points; the days ahead have no values yet. */
export const burnUp: ChartDatum[] = Array.from({ length: 14 }, (_, index) => ({
  label: `${index + 1} Dec`,
  values: {
    scope: index < 10 ? (index < 5 ? 26 : 30) : null,
    started: index < 10 ? [0, 3, 6, 9, 9, 12, 16, 19, 22, 24][index]! : null,
    completed: index < 10 ? [0, 0, 2, 4, 5, 8, 8, 12, 15, 19][index]! : null,
    pace: Math.round((30 / 13) * index),
  },
}));

export const burnUpSeries = [
  { key: 'scope', label: 'Scope', color: 'var(--lurt-text-muted)' },
  { key: 'started', label: 'Started', color: 'var(--lurt-chart-2)' },
  { key: 'completed', label: 'Completed', color: 'var(--lurt-chart-1)', area: true },
  { key: 'pace', label: 'Even pace', color: 'var(--lurt-text-muted)', dashed: true },
];
