/** A day is a `Date` by its local year, month and day; the time is ignored. */
export interface DateRange {
  start: Date;
  /** The last day of the range, which counts. */
  end: Date;
}

/** A range as it is picked in a calendar: the first day, then the last. */
export interface DateRangeSelection {
  start: Date;
  /** `null` while the last day is still to be picked. */
  end: Date | null;
}

/** 0 for Sunday to 6 for Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** The words a date picker has of its own. Replace any of them to translate them. */
export interface DatePickerLabels {
  /** @default 'Previous month' */
  previousMonth: string;
  /** @default 'Next month' */
  nextMonth: string;
  /** Names the calendar's button and dialog of a single date. @default 'Choose date' */
  chooseDate: string;
  /** The same for a range. @default 'Choose dates' */
  chooseDates: string;
  /** Names the button once there is a date, which follows. @default 'Change date' */
  changeDate: string;
  /** The same for a range. @default 'Change dates' */
  changeDates: string;
  /** Names the button that empties the field of a date. @default 'Clear date' */
  clearDate: string;
  /** The same for a range. @default 'Clear dates' */
  clearDates: string;
  /** Said after the first day of a range. @default 'start of range' */
  rangeStart: string;
  /** Said after the last day of a range. @default 'end of range' */
  rangeEnd: string;
  /** The footer of a range with nothing picked. @default 'Select a start date' */
  selectStart: string;
  /** The footer once the first day is picked. @default 'Select an end date' */
  selectEnd: string;
  /** The footer of a picked range. @default (count) => `${count} days`, or '1 day' */
  dayCount: (count: number) => string;
  /** @default 'Apply' */
  apply: string;
  /** @default 'Cancel' */
  cancel: string;
  /** Names the list of presets. @default 'Date presets' */
  presets: string;
  /** The preset that stands for no preset. An empty string leaves it out. @default 'Custom range' */
  customRange: string;
  /** The error for text that is no date. @default 'Enter a valid date' */
  invalidDate: string;
  /** The same for a range. @default 'Enter a valid date range' */
  invalidRange: string;
  /**
   * The error for a date before `min`, after `max` or refused by
   * `isDateDisabled`. @default 'This date is not available'
   */
  unavailableDate: string;
  /**
   * The error for a range that runs over a date `isDateDisabled` refuses.
   * @default 'The range includes a date that is not available'
   */
  unavailableInRange: string;
}
