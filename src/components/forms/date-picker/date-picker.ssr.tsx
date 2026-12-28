import type { Fixtures } from '../../../test/ssr-fixtures';
import { Calendar } from './calendar';
import { DatePicker } from './date-picker';
import { DatePresets } from './date-presets';
import { DateRangePicker } from './date-range-picker';
import { datePresets } from './presets';

const day = new Date(2026, 11, 31);
const range = { start: new Date(2026, 11, 14), end: new Date(2026, 11, 18) };

export const fixtures: Fixtures = {
  // Without a date to go by, the server draws no month and no today.
  Calendar: () => (
    <>
      <Calendar aria-label="Date" name="date" />
      <Calendar mode="range" confirm aria-label="Range" defaultValue={range} />
    </>
  ),
  DatePicker: () => <DatePicker aria-label="Date" name="date" defaultValue={day} defaultOpen />,
  DatePresets: () => <DatePresets defaultValue={range} />,
  DateRangePicker: () => (
    <DateRangePicker aria-label="Range" defaultValue={range} presets={datePresets} />
  ),
  datePresets: () => <span>{datePresets[0]!.label}</span>,
};
