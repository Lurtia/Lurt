// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { dayOf, isoDay } from './dates';
import { dateFormat } from './format';

const locales = [
  'en-GB',
  'en-US',
  'en-CA',
  'pl',
  'de',
  'fr',
  'es',
  'it',
  'pt-BR',
  'nl',
  'sv',
  'fi',
  'cs',
  'hu',
  'lt',
  'ru',
  'uk',
  'el',
  'tr',
  'he',
  'ar',
  'ar-EG',
  'fa-IR',
  'hi',
  'bn',
  'th-TH',
  'vi',
  'id',
  'ja-JP',
  'zh-CN',
  'zh-TW',
  'ko-KR',
  'ca-ES',
  'eu-ES',
  'mn-MN',
];

const today = dayOf(2026, 11, 27);
const samples = [
  dayOf(2026, 0, 1),
  dayOf(2026, 2, 5),
  dayOf(2026, 4, 31),
  dayOf(2026, 5, 9),
  dayOf(2026, 6, 14),
  dayOf(2026, 8, 30),
  dayOf(2026, 11, 31),
  dayOf(2028, 1, 29),
  dayOf(1999, 10, 11),
];

const formats: [string, Intl.DateTimeFormatOptions | undefined][] = [
  ['long', undefined],
  ['medium', { dateStyle: 'medium' }],
  ['numeric', { day: '2-digit', month: '2-digit', year: 'numeric' }],
  ['full', { dateStyle: 'full' }],
];

const ranges: [number, number][] = [
  [dayOf(2026, 11, 14), dayOf(2026, 11, 18)],
  [dayOf(2026, 10, 28), dayOf(2026, 11, 3)],
  [dayOf(2026, 11, 28), dayOf(2027, 0, 3)],
  [dayOf(2026, 11, 14), dayOf(2026, 11, 14)],
];

describe.each(locales)('%s', (locale) => {
  it.each(formats)('reads back the %s date it writes', (_, options) => {
    const format = dateFormat(locale, options);
    for (const day of samples) {
      const text = format.format(day);
      const read = format.parse(text, today);
      expect(read === null ? null : isoDay(read), text).toBe(isoDay(day));
    }
  });

  it('reads back the range it writes', () => {
    const format = dateFormat(locale);
    for (const range of ranges) {
      const text = format.formatRange(...range);
      expect(format.parseRange(text, today)?.map(isoDay), text).toEqual(range.map(isoDay));
    }
  });
});

// Every day, not only the samples above: some names are two words or carry an ending.
describe.each(['ca-ES', 'eu-ES', 'mn-MN', 'ml', 'cy'])('%s through the year', (locale) => {
  it.each(formats)('reads back the %s date of every day', (_, options) => {
    const format = dateFormat(locale, options);
    for (let day = dayOf(2026, 0, 1); day <= dayOf(2026, 11, 31); day++) {
      const text = format.format(day);
      const read = format.parse(text, today);
      expect(read === null ? null : isoDay(read), text).toBe(isoDay(day));
    }
  });

  it('reads back a range from every month into the next', () => {
    const format = dateFormat(locale);
    for (let month = 0; month < 12; month++) {
      for (const range of [
        [dayOf(2026, month, 14), dayOf(2026, month, 18)],
        [dayOf(2026, month, 28), dayOf(2026, month + 1, 3)],
      ] as const) {
        const text = format.formatRange(...range);
        expect(format.parseRange(text, today)?.map(isoDay), text).toEqual(range.map(isoDay));
      }
    }
  });
});

describe('typed dates', () => {
  const british = dateFormat('en-GB');
  const american = dateFormat('en-US');
  const read = (text: string, format = british) => {
    const day = format.parse(text, today);
    return day === null ? null : isoDay(day);
  };

  it.each([
    ['31/12/2026', '2026-12-31'],
    ['3.4.2026', '2026-04-03'],
    ['3-4-26', '2026-04-03'],
    ['31 12 2026', '2026-12-31'],
    ['31122026', '2026-12-31'],
    ['2026-04-03', '2026-04-03'],
    ['2026/4/3', '2026-04-03'],
    ['31 dec', '2026-12-31'],
    ['31/12', '2026-12-31'],
    ['Dec 31 2027', '2027-12-31'],
    ['1st January 2027', '2027-01-01'],
    ['  5 SEPT 2026 ', '2026-09-05'],
    ['5 septem 2026', '2026-09-05'],
    ['1 1 99', '1999-01-01'],
    ['1 1 30', '2030-01-01'],
  ])('reads %s', (text, day) => expect(read(text)).toBe(day));

  it.each([
    '',
    'tomorrow',
    '31',
    'December',
    'December 2026',
    '31/02/2026',
    '29/02/2026',
    '13/13/2026',
    '0/1/2026',
    '1/1/202',
    '1/1/1/1',
    '31 ju 2026',
    '1 jan feb',
  ])('refuses "%s"', (text) => expect(read(text)).toBeNull());

  // A range writes the months of Vietnamese with a number, "tháng 1", which is
  // no name to look for: it is also the start of "tháng 13".
  it.each(['vi', 'vi-VN'])('takes no number for the name of a month in %s', (locale) => {
    const format = dateFormat(locale);
    expect(read('tháng 13 2026', format)).toBeNull();
    expect(read('thg 15 2026', dateFormat(locale, { dateStyle: 'medium' }))).toBeNull();
    expect(read('5 tháng 12 2026', format)).toBe('2026-12-05');
  });

  it('follows the order of the locale', () => {
    expect(read('3/4/2026', american)).toBe('2026-03-04');
    expect(read('3/4/2026')).toBe('2026-04-03');
    expect(read('12/31/2026', american)).toBe('2026-12-31');
    expect(read('12/31/2026')).toBeNull();
  });

  it.each([
    ['14 – 18 December', '2026-12-14', '2026-12-18'],
    ['14 - 18 December 2026', '2026-12-14', '2026-12-18'],
    ['14 to 18 dec', '2026-12-14', '2026-12-18'],
    ['28/12 – 3/1/2027', '2026-12-28', '2027-01-03'],
    ['28/12/2026 – 3/1', '2026-12-28', '2027-01-03'],
    ['18/12/2026 – 14/12/2026', '2026-12-14', '2026-12-18'],
    ['2026-12-14 – 2026-12-18', '2026-12-14', '2026-12-18'],
    ['14 December 2026', '2026-12-14', '2026-12-14'],
  ])('reads the range %s', (text, start, end) => {
    expect(british.parseRange(text, today)?.map(isoDay)).toEqual([start, end]);
  });

  it.each(['14', '14 – 18', '14 – 18 – 20 December', '14 – 32 December'])(
    'refuses the range "%s"',
    (text) => expect(british.parseRange(text, today)).toBeNull(),
  );
});

describe('names', () => {
  const names = (locale: string) =>
    dateFormat(locale)
      .weekdays(1)
      .map((day) => day.short);

  it('writes the days of the week as the design does, from Monday', () => {
    expect(names('en-GB')).toEqual(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
  });

  it('falls back to single letters where two do not tell the days apart', () => {
    for (const locale of ['ar', 'he', 'ja-JP', 'pl', 'de']) {
      expect(new Set(names(locale)).size, locale).toBe(7);
    }
  });
});
