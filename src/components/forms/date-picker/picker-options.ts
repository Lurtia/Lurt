import type { PopoverContentProps } from '../../overlays/popover';
import type { CalendarOptions } from './calendar';
import type { DateFieldTextProps } from './date-field';

/** What the picker of a single date and of a range share. */
export interface DatePickerOptions extends CalendarOptions, DateFieldTextProps {
  /** Whether the calendar is open. */
  open?: boolean;
  /** Whether it is open at first. @default false */
  defaultOpen?: boolean;
  /** Called when the calendar should open or close. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How the field writes a date. What it writes, it reads back when typed.
   * @default { day: 'numeric', month: 'long', year: 'numeric' }
   */
  formatOptions?: Intl.DateTimeFormatOptions;
  /** Goes on the popup with the calendar. */
  popupClassName?: string;
  /** Where the popup with the calendar is portalled to. @default document.body */
  container?: PopoverContentProps['container'];
}
