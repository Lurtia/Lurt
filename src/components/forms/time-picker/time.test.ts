import { describe, expect, it } from 'vitest';

import {
  fromMinutes,
  isAllowed,
  minuteList,
  nearestAllowed,
  outOfRange,
  startTime,
  toMinutes,
} from './time';
import { createTimeFormat } from './time-format';
import { typeDigit } from './type-digit';

describe('time arithmetic', () => {
  it('reads and writes "HH:mm"', () => {
    expect(toMinutes('14:30')).toBe(870);
    expect(toMinutes('9:05')).toBe(545);
    expect(toMinutes('14:30:59')).toBe(870);
    for (const bad of ['', null, undefined, '24:00', '12:60', '1430', 'noon']) {
      expect(toMinutes(bad)).toBeNull();
    }
    expect(fromMinutes(545)).toBe('09:05');
  });

  it('knows the range, also one over midnight', () => {
    const day = { min: '09:00', max: '17:00' };
    expect(outOfRange(toMinutes('08:59')!, day)).toBe('under');
    expect(outOfRange(toMinutes('09:00')!, day)).toBeNull();
    expect(outOfRange(toMinutes('17:01')!, day)).toBe('over');
    const night = { min: '22:00', max: '02:00' };
    expect(outOfRange(toMinutes('23:30')!, night)).toBeNull();
    expect(outOfRange(toMinutes('01:00')!, night)).toBeNull();
    expect(outOfRange(toMinutes('03:00')!, night)).toBe('over');
    expect(outOfRange(toMinutes('21:00')!, night)).toBe('under');
    expect(isAllowed(720, { isTimeDisabled: (time) => time === '12:00' })).toBe(false);
  });

  it('lists the minutes of a step, with any others', () => {
    expect(minuteList(15)).toEqual([0, 15, 30, 45]);
    expect(minuteList(15, [32])).toEqual([0, 15, 30, 32, 45]);
    expect(minuteList(0)).toHaveLength(60);
    expect(minuteList(90)).toEqual([0]);
  });

  it('finds the allowed time nearest to one, in the same hour first', () => {
    const minutes = minuteList(15);
    const limits = { min: '09:00', max: '17:30' };
    expect(fromMinutes(nearestAllowed(toMinutes('17:45')!, limits, minutes))).toBe('17:30');
    expect(fromMinutes(nearestAllowed(toMinutes('05:15')!, limits, minutes))).toBe('09:00');
    const lunch = { isTimeDisabled: (time: string) => time >= '12:00' && time < '12:45' };
    expect(fromMinutes(nearestAllowed(toMinutes('12:00')!, lunch, minutes))).toBe('12:45');
    // With nothing allowed, what was asked for.
    expect(nearestAllowed(60, { isTimeDisabled: () => true }, minutes)).toBe(60);
  });

  it('starts a picker without a value at min, or at noon', () => {
    expect(startTime({}, minuteList(5))).toBe(720);
    expect(startTime({ min: '15:00' }, minuteList(5))).toBe(900);
    expect(startTime({ max: '10:00' }, minuteList(5))).toBe(600);
  });
});

describe('time format', () => {
  const uk = createTimeFormat('en-GB', 'h23');
  const us = createTimeFormat('en-US', 'h12');

  it('writes both clocks', () => {
    expect(uk.time(870)).toBe('14:30');
    expect(uk.time(5)).toBe('00:05');
    expect(us.time(870).replace(/\s/g, ' ')).toBe('2:30 PM');
    expect(us.hour(0)).toBe('12');
    expect(us.hour(14)).toBe('2');
    expect(uk.hour(2)).toBe('02');
    expect(us.periods).toEqual(['AM', 'PM']);
    expect(us.periodFirst).toBe(false);
    expect(createTimeFormat('ko-KR', 'h12').periodFirst).toBe(true);
  });

  it('writes and reads the digits and separator of the locale', () => {
    const arabic = createTimeFormat('ar-EG', 'h23');
    expect(arabic.minute(30)).toBe('٣٠');
    expect(arabic.parse(arabic.time(870))).toBe(870);
    const finnish = createTimeFormat('fi-FI', 'h23');
    expect(finnish.separator).toBe('.');
    expect(finnish.parse('14.30')).toBe(870);
  });

  it.each([
    ['14:30', 870],
    ['1430', 870],
    ['930', 570],
    ['9', 540],
    ['14h30', 870],
    ['14 30', 870],
    ['2:30 pm', 870],
    ['2:30p.m.', 870],
    ['12:00 am', 0],
    ['25:00', null],
    ['12:75', null],
    ['13:00 pm', null],
    ['noon', null],
    ['', null],
    ['1:2:3', null],
    ['12345', null],
  ])('reads %j on a 24-hour clock', (text, expected) => {
    expect(uk.parse(text)).toBe(expected);
  });

  it('takes the half of the day it is told where none is typed', () => {
    expect(us.parse('2:30')).toBe(150);
    expect(us.parse('2:30', 1)).toBe(870);
    expect(us.parse('14:30')).toBe(870);
  });

  it('knows when a time has been typed to its end', () => {
    for (const text of ['14:30', '9:00', '1430']) expect(uk.complete(text)).toBe(true);
    for (const text of ['1', '14', '14:3', '143', 'x']) expect(uk.complete(text)).toBe(false);
    expect(us.complete('2:30')).toBe(false);
    expect(us.complete('2:30 p')).toBe(true);
  });
});

describe('typing into a part', () => {
  it('waits for a second digit only where one can follow', () => {
    expect(typeDigit('', '1', 0, 23)).toEqual({ value: 1, buffer: '1', done: false });
    expect(typeDigit('1', '4', 0, 23)).toEqual({ value: 14, buffer: '', done: true });
    expect(typeDigit('', '3', 0, 23)).toEqual({ value: 3, buffer: '', done: true });
    expect(typeDigit('2', '9', 0, 23)).toEqual({ value: 9, buffer: '', done: true });
  });

  it('holds a leading nought that is no hour of a 12-hour clock', () => {
    expect(typeDigit('', '0', 1, 12)).toEqual({ value: null, buffer: '0', done: false });
    expect(typeDigit('0', '9', 1, 12)).toEqual({ value: 9, buffer: '', done: true });
  });
});
