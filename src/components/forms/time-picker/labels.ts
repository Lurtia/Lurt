/** The built-in words of the time picker, to be replaced for translation. */
export interface TimeLabels {
  /** Names a panel without a label of its own. @default 'Time' */
  time: string;
  /** @default 'Hour' */
  hour: string;
  /** @default 'Minute' */
  minute: string;
  /** Names the choice of AM or PM. @default 'AM or PM' */
  period: string;
  /** @default 'Previous hour' */
  previousHour: string;
  /** @default 'Next hour' */
  nextHour: string;
  /** @default 'Previous minute' */
  previousMinute: string;
  /** @default 'Next minute' */
  nextMinute: string;
  /** Names the shortcuts under the typed time. @default 'Suggested times' */
  presets: string;
  /** Names the grid of slots. @default 'Available times' */
  slots: string;
  /** @default 'No times available' */
  noSlots: string;
  /** Said after the time a wheel shows while nothing is picked. @default 'not selected' */
  notSelected: string;
  /** The clock button of a field. @default 'Choose time' */
  choose: string;
  /** The button that closes the sheet. @default 'Done' */
  done: string;
  /** The message for what cannot be read as a time. */
  invalid: (example: string) => string;
  /** The message for a time before `min`. */
  tooEarly: (min: string) => string;
  /** The message for a time after `max`. */
  tooLate: (max: string) => string;
  /** The message for a time outside a range that runs over midnight. */
  outside: (min: string, max: string) => string;
  /** The message for a time `isTimeDisabled` turns down. */
  unavailable: string;
}

export const defaultLabels: TimeLabels = {
  time: 'Time',
  hour: 'Hour',
  minute: 'Minute',
  period: 'AM or PM',
  previousHour: 'Previous hour',
  nextHour: 'Next hour',
  previousMinute: 'Previous minute',
  nextMinute: 'Next minute',
  presets: 'Suggested times',
  slots: 'Available times',
  noSlots: 'No times available',
  notSelected: 'not selected',
  choose: 'Choose time',
  done: 'Done',
  invalid: (example) => `Enter a time such as ${example}`,
  tooEarly: (min) => `Choose ${min} or later`,
  tooLate: (max) => `Choose ${max} or earlier`,
  outside: (min, max) => `Choose a time from ${min} to ${max}`,
  unavailable: 'That time is not available',
};
