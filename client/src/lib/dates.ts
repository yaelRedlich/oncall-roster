import dayjs from 'dayjs';

const TIME_FORMAT = 'HH:mm';
const DAY_AND_TIME_FORMAT = 'ddd HH:mm';
const LONG_DATE_TIME_FORMAT = 'dddd, D MMMM · HH:mm';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export function formatLongDateTime(date: Date): string {
  return dayjs(date).format(LONG_DATE_TIME_FORMAT);
}

/** "17:00" on the same day as `reference`, otherwise with the weekday: "Tue 10:00". */
export function formatTimeOnDay(date: Date, reference: Date): string {
  return dayjs(date).format(
    dayjs(date).isSame(reference, 'day') ? TIME_FORMAT : DAY_AND_TIME_FORMAT,
  );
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
