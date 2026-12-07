import dayjs from 'dayjs';

export interface DateRange {
  from: Date;
  to: Date;
}

const TIME_FORMAT = 'HH:mm';
const DAY_AND_TIME_FORMAT = 'ddd HH:mm';
const SHORT_DATE_FORMAT = 'ddd, D MMM';
const LONG_DATE_TIME_FORMAT = 'dddd, D MMMM · HH:mm';
/** Mantine date inputs pass their value as a local date-time string in this format. */
const PICKER_VALUE_FORMAT = 'YYYY-MM-DD HH:mm:ss';
export const PICKER_DISPLAY_FORMAT = 'ddd, D MMM YYYY · HH:mm';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const HOURS_PER_DAY = 24;

export function formatShortDate(date: Date): string {
  return dayjs(date).format(SHORT_DATE_FORMAT);
}

export function formatLongDateTime(date: Date): string {
  return dayjs(date).format(LONG_DATE_TIME_FORMAT);
}

/** "17:00" on the same day as `reference`, otherwise with the weekday: "Tue 10:00". */
export function formatTimeOnDay(date: Date, reference: Date): string {
  return dayjs(date).format(
    dayjs(date).isSame(reference, 'day') ? TIME_FORMAT : DAY_AND_TIME_FORMAT,
  );
}

/** "09:00 – 17:00"; shifts of a day or longer show the weekday: "Mon 08:00 – Fri 18:00". */
export function formatTimeRange(start: Date, end: Date): string {
  const format =
    dayjs(end).diff(start, 'hour', true) < HOURS_PER_DAY ? TIME_FORMAT : DAY_AND_TIME_FORMAT;
  return `${dayjs(start).format(format)} – ${dayjs(end).format(format)}`;
}

/** "4d 10h", "8h", "2h 30m", "45m". */
export function formatDuration(from: Date, to: Date): string {
  const totalMinutes = Math.max(0, dayjs(to).diff(from, 'minute'));
  const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const hours = Math.floor((totalMinutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);
  return parts.join(' ');
}

/** Start and end of the local calendar day that contains `date`. */
export function getLocalDayRange(date: Date): DateRange {
  return { from: dayjs(date).startOf('day').toDate(), to: dayjs(date).endOf('day').toDate() };
}

export function toPickerValue(date: Date): string {
  return dayjs(date).format(PICKER_VALUE_FORMAT);
}

export function fromPickerValue(value: string): Date {
  return dayjs(value).toDate();
}

/** The next full hour: 14:20 → 15:00. */
export function getNextWholeHour(date: Date): Date {
  return dayjs(date).add(1, 'hour').startOf('hour').toDate();
}

export function addHours(date: Date, hours: number): Date {
  return dayjs(date).add(hours, 'hour').toDate();
}
