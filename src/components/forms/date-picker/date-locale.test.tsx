// What a picker writes in without a `locale`.
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TimeField } from '../time-picker/time-field';
import { Calendar } from './calendar';
import { DatePicker } from './date-picker';
import { DateRangePicker } from './date-range-picker';

const day = new Date(2026, 11, 31);
const range = { start: new Date(2026, 11, 14), end: new Date(2026, 11, 18) };

/** The visitor's, which here is that of the machine the tests run on. */
const visitors = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  calendar: 'gregory',
});

describe('without a locale', () => {
  it('writes American English on a server, as times are', () => {
    const html = renderToString(
      <>
        <DatePicker aria-label="Date" defaultValue={day} />
        <DateRangePicker aria-label="Range" defaultValue={range} />
        <Calendar aria-label="Calendar" defaultValue={day} today={day} />
        <TimeField aria-label="Time" defaultValue="14:30" hourCycle="h12" />
      </>,
    );
    expect(html).toContain('value="December 31, 2026"');
    // Thin spaces round the dash.
    expect(html).toContain('value="December 14\u2009–\u200918, 2026"');
    expect(html).toContain('Thursday, December 31, 2026');
    expect(html).toContain('value="2:30 PM"');
  });

  it('writes in the language of the visitor in the browser', () => {
    render(<DatePicker aria-label="Date" defaultValue={day} />);
    expect(screen.getByRole('combobox')).toHaveValue(visitors.format(day));
  });

  it('writes what it is told on both sides', () => {
    const html = renderToString(<DatePicker aria-label="Date" defaultValue={day} locale="pl" />);
    expect(html).toContain('value="31 grudnia 2026"');
  });
});
