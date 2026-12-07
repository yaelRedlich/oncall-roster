import { ShiftStatus, type Shift } from './types';

/** Display-only copy of the server rule: active while start <= now < end. */
export function getShiftStatus(
  { start, end }: Pick<Shift, 'start' | 'end'>,
  now: Date,
): ShiftStatus {
  if (now < start) return ShiftStatus.Upcoming;
  if (now < end) return ShiftStatus.Active;
  return ShiftStatus.Ended;
}
