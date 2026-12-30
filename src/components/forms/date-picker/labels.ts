import type { DatePickerLabels } from './types';

const defaults: DatePickerLabels = {
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  chooseDate: 'Choose date',
  chooseDates: 'Choose dates',
  changeDate: 'Change date',
  changeDates: 'Change dates',
  clearDate: 'Clear date',
  clearDates: 'Clear dates',
  rangeStart: 'start of range',
  rangeEnd: 'end of range',
  selectStart: 'Select a start date',
  selectEnd: 'Select an end date',
  dayCount: (count) => (count === 1 ? '1 day' : `${count} days`),
  apply: 'Apply',
  cancel: 'Cancel',
  presets: 'Date presets',
  customRange: 'Custom range',
  invalidDate: 'Enter a valid date',
  invalidRange: 'Enter a valid date range',
  unavailableDate: 'This date is not available',
  unavailableInRange: 'The range includes a date that is not available',
};

export const withDefaults = (labels: Partial<DatePickerLabels> | undefined): DatePickerLabels => ({
  ...defaults,
  ...labels,
});
