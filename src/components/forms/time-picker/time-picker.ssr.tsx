import type { Fixtures } from '../../../test/ssr-fixtures';
import { TimeField } from './time-field';
import { TimePicker } from './time-picker';
import { TimeSlot } from './time-slot';

export const fixtures: Fixtures = {
  TimeField: () => <TimeField label="Start" defaultValue="14:30" />,
  TimePicker: () => (
    <>
      <TimePicker aria-label="Wheel" defaultValue="14:30" />
      <TimePicker type="typed" label="Typed" defaultValue="14:30" />
      <TimePicker type="slots" label="Slots" defaultValue="10:30" hourCycle="h12" />
    </>
  ),
  TimeSlot: () => (
    <TimePicker type="slots" aria-label="Slots">
      <TimeSlot value="10:30" />
    </TimePicker>
  ),
};
