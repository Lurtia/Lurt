import { type Fixtures } from '../../../test/ssr-fixtures';
import { BarChart } from './bar-chart';
import { LineChart } from './line-chart';
import { ScatterChart } from './scatter-chart';

const data = [
  { label: 'Jan', values: { a: 1, b: 2 } },
  { label: 'Feb', values: { a: 3, b: null } },
];
const series = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
];

export const fixtures: Fixtures = {
  BarChart: () => (
    <BarChart aria-label="Sales" data={data} series={series} defaultActiveIndex={0} />
  ),
  LineChart: () => (
    <LineChart aria-label="Sales" data={data} series={series} defaultActiveIndex={1} />
  ),
  ScatterChart: () => (
    <ScatterChart aria-label="Times" points={[{ key: 'a', x: 1, y: 2, label: 'A' }]} />
  ),
};
