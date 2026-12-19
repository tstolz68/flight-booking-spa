import { addDaysISO, addMinutes, formatDuration, formatTime } from '../utils/time.js';

describe('addMinutes', () => {
  it('adds minutes within the same day', () => {
    expect(addMinutes('06:15', 95)).toEqual({ time: '07:50', nextDay: false });
  });

  it('flags arrivals that roll past midnight', () => {
    expect(addMinutes('23:30', 45)).toEqual({ time: '00:15', nextDay: true });
  });
});

describe('formatTime', () => {
  it.each([
    ['00:05', '12:05 AM'],
    ['06:15', '6:15 AM'],
    ['12:00', '12:00 PM'],
    ['20:55', '8:55 PM'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatTime(input)).toBe(expected);
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45m'],
    [120, '2h'],
    [135, '2h 15m'],
  ])('formats %i minutes as %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });
});

describe('addDaysISO', () => {
  it('handles month and year boundaries', () => {
    expect(addDaysISO('2026-12-28', 7)).toBe('2027-01-04');
  });
});
