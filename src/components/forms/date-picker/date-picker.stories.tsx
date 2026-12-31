import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { Button } from '../button';
import { Field } from '../field';
import { Modal, ModalContent, ModalTrigger } from '../../overlays/modal';
import { SheetOnPhonesProvider } from '../../overlays/sheet';
import { Calendar } from './calendar';
import { DatePicker } from './date-picker';
import { DatePresets } from './date-presets';
import { DateRangePicker } from './date-range-picker';
import { DayCell, type DayCellState } from './day-cell';
import { datePresets } from './presets';
import type { DateRange } from './types';

// The day the design is drawn on, so that the stories look alike on any day.
const today = new Date(2026, 11, 27);
const december = (day: number) => new Date(2026, 11, day);
const holiday = { start: december(14), end: december(18) };
const taken = (date: Date) =>
  date.getMonth() === 11 && (date.getDate() === 10 || date.getDate() === 11);
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

const sizes = ['sm', 'md', 'lg'] as const;

const meta = {
  title: 'Forms/DatePicker',
  component: DatePicker,
  args: {
    label: 'Due date',
    size: 'md',
    placeholder: 'Select a date',
    locale: 'en-GB',
    weekStartsOn: 1,
  },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    placeholder: { control: 'text' },
    size: { control: 'inline-radio', options: sizes },
    locale: { control: 'select', options: ['en-GB', 'en-US', 'pl', 'de', 'ja-JP', 'ar-EG'] },
    weekStartsOn: { control: 'select', options: [0, 1, 2, 3, 4, 5, 6] },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    loading: { control: 'boolean' },
    required: { control: 'boolean' },
    clearable: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-78 max-w-full">
      <DatePicker {...args} today={today} />
    </div>
  ),
};

const days: [string, DayCellState & { band?: 'start' | 'middle' | 'end'; hover?: boolean }][] = [
  ['Default', {}],
  ['Hover', { hover: true }],
  ['Today', { today: true }],
  ['Selected', { picked: true }],
  ['Outside', { outside: true }],
  ['Disabled', { out: true }],
  ['Range start', { picked: true, band: 'start' }],
  ['Range middle', { inside: true, band: 'middle' }],
  ['Range end', { picked: true, band: 'end' }],
];

const bands = { start: 'start-1/2 w-1/2', middle: 'start-0 w-full', end: 'start-0 w-1/2' };

/** The `Day` component set of the Figma page. */
export const Days: Story = {
  parameters: { pseudo: { hover: ["[data-state-cell='hover'] > [data-day]"] } },
  render: () => (
    <div data-matrix="" className="flex flex-wrap gap-8">
      {days.map(([name, { band, hover, ...state }]) => (
        <div key={name} className="flex flex-col items-center gap-3">
          <span className="text-body-xs-semibold text-text-muted">{name}</span>
          <div data-state-cell={hover ? 'hover' : undefined} className="relative size-10">
            {band ? (
              <span aria-hidden className={`absolute inset-y-0 bg-accent-soft ${bands[band]}`} />
            ) : null}
            {/* As in the calendar, where a day that cannot be picked says so. */}
            <DayCell {...state} aria-disabled={state.out} data-day="">
              14
            </DayCell>
          </div>
        </div>
      ))}
    </div>
  ),
};

/** The "Examples" of the Figma page. */
export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-10">
      <div className="flex w-78 max-w-full flex-col gap-2">
        <DatePicker label="Due date" size="md" defaultValue={december(31)} today={today} />
        <Calendar
          aria-label="Due date calendar"
          defaultValue={december(31)}
          today={today}
          isDateDisabled={taken}
        />
      </div>
      <div className="flex w-78 max-w-full flex-col gap-2">
        <DateRangePicker label="Holiday" size="md" defaultValue={holiday} today={today} />
        <Calendar mode="range" confirm defaultValue={holiday} today={today} />
      </div>
      <DatePresets today={today} defaultValue={{ start: december(21), end: december(27) }} />
      <DatePicker
        className="w-70"
        label="Delivery date"
        size="md"
        defaultValue={december(21)}
        today={today}
        loading
        loadingLabel=""
      />
    </div>
  ),
};

/** Each size, filled, empty, disabled and with an error. */
export const AllStates: Story = {
  render: () => (
    <div data-matrix="" className="flex flex-wrap items-start gap-6">
      {sizes.map((size) => (
        <div key={size} className="flex w-60 flex-col gap-4">
          <DatePicker size={size} label={`Empty, ${size}`} today={today} />
          <DatePicker
            size={size}
            label={`Filled, ${size}`}
            defaultValue={december(31)}
            helper="Any weekday."
            today={today}
          />
          <DatePicker
            size={size}
            label={`Disabled, ${size}`}
            defaultValue={december(31)}
            disabled
            today={today}
          />
          <DatePicker
            size={size}
            label={`Read only, ${size}`}
            defaultValue={december(31)}
            readOnly
            today={today}
          />
          <DatePicker
            size={size}
            label={`Error, ${size}`}
            defaultValue={december(31)}
            error="Pick a day after today."
            today={today}
          />
          <DateRangePicker
            size={size}
            label={`Loading, ${size}`}
            defaultValue={holiday}
            loading
            loadingLabel=""
            today={today}
          />
        </div>
      ))}
    </div>
  ),
};

/** The calendar of the popup, on its own. */
export const SingleCalendar: Story = {
  render: () => (
    <Calendar aria-label="Due date" defaultValue={december(14)} today={today} data-testid="cal" />
  ),
};

/** The band of a range where it wraps to the next week, and across months. */
export const RangeCalendar: Story = {
  render: () => (
    <Calendar
      mode="range"
      aria-label="Holiday"
      defaultValue={{ start: december(9), end: new Date(2027, 0, 13) }}
      today={today}
    />
  ),
};

/** The calendar with the footer of the design: nothing changes before Apply. */
export const RangeWithFooter: Story = {
  render: function Render() {
    const [applied, setApplied] = useState('nothing yet');
    return (
      <div className="flex flex-col gap-3">
        <Calendar
          mode="range"
          confirm
          aria-label="Holiday"
          today={today}
          onValueChange={(range) =>
            setApplied(range ? `${range.start.getDate()} to ${range.end!.getDate()}` : 'nothing')
          }
        />
        <output className="text-body-sm text-text-muted">Applied: {applied}</output>
      </div>
    );
  },
};

/** A single date in a popup, open at first. */
export const Open: Story = {
  render: () => (
    <div className="h-110 w-78 max-w-full">
      <DatePicker
        label="Due date"
        size="md"
        defaultValue={december(31)}
        today={today}
        defaultOpen
      />
    </div>
  ),
};

/** A range with its presets, which move under the calendar's width on a phone. */
export const RangeWithPresets: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col">
      <DateRangePicker
        label="Report period"
        size="md"
        presets={datePresets}
        defaultValue={{ start: december(21), end: december(27) }}
        today={today}
        name="period"
      />
    </div>
  ),
};

export const RangeInField: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col">
      <DateRangePicker label="Holiday" size="md" defaultValue={holiday} today={today} />
    </div>
  ),
};

/** `min`, `max` and single days that cannot be picked. */
export const Constraints: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col">
      <DatePicker
        label="Appointment"
        helper="A weekday from 7 December to 22 January."
        size="md"
        min={december(7)}
        max={new Date(2027, 0, 22)}
        isDateDisabled={weekend}
        today={today}
      />
    </div>
  ),
};

/** A range cannot run over a day that cannot be picked. */
export const RangeConstraints: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col">
      <DateRangePicker
        label="Stay"
        helper="Weekends are booked."
        size="md"
        isDateDisabled={weekend}
        today={today}
      />
    </div>
  ),
};

/** Submitting, resetting and the browser's validation. */
export const InForm: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    return (
      <form
        className="flex w-78 max-w-full flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSent(new URLSearchParams(data as unknown as Record<string, string>).toString());
        }}
      >
        <DatePicker label="Due date" name="due" size="md" required today={today} />
        <DateRangePicker
          label="Holiday"
          name="holiday"
          size="md"
          defaultValue={holiday}
          today={today}
        />
        <Field label="Born" message="The year counts.">
          <DatePicker name="born" size="md" today={today} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Button type="reset" variant="ghost">
            Reset
          </Button>
        </div>
        <output className="text-body-sm wrap-anywhere text-text-muted">{sent}</output>
      </form>
    );
  },
};

/** The parent holds the value, and can refuse a change. */
export const Controlled: Story = {
  render: function Render() {
    const [value, setValue] = useState<Date | null>(december(14));
    const [range, setRange] = useState<DateRange | null>(holiday);
    const [refuse, setRefuse] = useState(false);
    return (
      <div className="flex w-78 max-w-full flex-col gap-4">
        <DatePicker
          label="Due date"
          value={value}
          onValueChange={(next) => !refuse && setValue(next)}
          today={today}
        />
        <DateRangePicker
          label="Holiday"
          value={range}
          onValueChange={(next) => !refuse && setRange(next)}
          today={today}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setValue(new Date(2027, 2, 3))}>
            Set 3 March
          </Button>
          <Button variant="secondary" aria-pressed={refuse} onClick={() => setRefuse(!refuse)}>
            Refuse changes
          </Button>
        </div>
      </div>
    );
  },
};

/** Names, digits, order and first day of the week of other places. */
export const Locales: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {(
        [
          ['pl', 'Termin', 1],
          ['en-US', 'Due date', 0],
          ['ja-JP', '期日', 0],
          ['ar-EG', 'تاريخ', 6],
        ] as const
      ).map(([locale, label, first]) => (
        <div
          key={locale}
          lang={locale}
          // Right to left is the page's to say, not the locale's.
          dir={locale.startsWith('ar') ? 'rtl' : undefined}
          className="flex w-78 max-w-full flex-col gap-2"
        >
          <DatePicker
            label={label}
            locale={locale}
            weekStartsOn={first}
            defaultValue={december(31)}
            today={today}
          />
          <Calendar
            aria-label={label}
            locale={locale}
            weekStartsOn={first}
            defaultValue={december(31)}
            today={today}
          />
        </div>
      ))}
    </div>
  ),
};

/** Months of four, five and six weeks in a row. */
export const Weeks: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Calendar aria-label="Weeks" defaultMonth={new Date(2027, 0, 1)} today={today} />
      <p className="text-body-sm text-text-muted">What follows moves with the calendar.</p>
    </div>
  ),
};

function Late() {
  const [loading, setLoading] = useState(false);
  const [wrong, setWrong] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <div className="flex w-78 max-w-full flex-col gap-3">
      <DatePicker
        label="Delivery date"
        size="md"
        loading={loading}
        error={wrong ? 'Nothing is delivered that day.' : undefined}
        today={today}
      />
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setLoading(true)}>
          Load
        </Button>
        <Button variant="secondary" onClick={() => setWrong(!wrong)}>
          Toggle error
        </Button>
      </div>
    </div>
  );
}

export const Motion: Story = { render: () => <Late /> };

/** Escape closes the calendar, then the dialog. */
export const InModal: Story = {
  render: () => (
    <Modal>
      <ModalTrigger>Plan a trip</ModalTrigger>
      <ModalContent title="Plan a trip">
        <div className="flex flex-col gap-4">
          <DatePicker label="Departure" size="md" today={today} />
          <DateRangePicker label="Stay" size="md" today={today} presets={datePresets} />
        </div>
      </ModalContent>
    </Modal>
  ),
};

/** The calendar portalled into an element of your own, here one far below the fields. */
export const InContainer: Story = {
  render: function Render() {
    const [container, setContainer] = useState<HTMLElement | null>(null);
    return (
      <div className="flex w-78 max-w-full flex-col gap-4">
        <div className="h-[900px]" />
        <DatePicker label="Departure" today={today} container={container} />
        <DateRangePicker label="Stay" today={today} container={container} />
        <div className="h-[900px]" />
        <div ref={setContainer} data-testid="container" className="relative" />
      </div>
    );
  },
};

/** On a phone the calendar comes up as a sheet from the bottom edge. */
export const Sheet: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col gap-4">
      <DatePicker label="Departure" today={today} sheetOnPhones />
      <DateRangePicker label="Stay" today={today} presets={datePresets} sheetOnPhones />
      {/* Its own word goes before the provider's. */}
      <SheetOnPhonesProvider>
        <DatePicker label="Return" today={today} sheetOnPhones={false} />
      </SheetOnPhonesProvider>
    </div>
  ),
};

/** A filled field has a button that empties it, in each size. */
export const Clearable: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col gap-4">
      {sizes.map((size) => (
        <DatePicker
          key={size}
          size={size}
          label={`Due date, ${size}`}
          defaultValue={december(31)}
          today={today}
        />
      ))}
      <DateRangePicker label="Holiday" size="md" defaultValue={holiday} today={today} />
      <DatePicker label="Empty" size="md" today={today} />
      <DatePicker
        label="Not clearable"
        size="md"
        clearable={false}
        defaultValue={december(31)}
        today={today}
      />
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-78 max-w-full flex-col gap-4">
      <DatePicker
        label="The day on which the contract with every supplier has to be signed"
        helper="Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenantragsformular"
        defaultValue={december(31)}
        today={today}
      />
      <Calendar
        mode="range"
        confirm
        aria-label="Zeitraum"
        locale="de"
        defaultValue={holiday}
        today={today}
        labels={{
          apply: 'Auswahl übernehmen',
          cancel: 'Auswahl verwerfen',
          dayCount: (count) => `Insgesamt ${count} Kalendertage ausgewählt`,
        }}
      />
      <DatePresets
        today={today}
        presets={[
          {
            id: 'long',
            label: 'The fourth quarter of the financial year before the one now running',
            range: () => holiday,
          },
        ]}
      />
    </div>
  ),
};
