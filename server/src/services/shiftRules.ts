import { hoursToMilliseconds, minutesToMilliseconds } from 'date-fns';
import { MAX_SHIFT_DURATION_HOURS } from '../constants/shift';
import { ConflictError, ValidationError } from '../errors/AppError';
import type { ShiftRecord, ShiftTimes } from '../types/shift';

export const ShiftStatus = {
  Upcoming: 'upcoming',
  Active: 'active',
  Ended: 'ended',
} as const;

export type ShiftStatus = (typeof ShiftStatus)[keyof typeof ShiftStatus];

type ShiftChange = Omit<ShiftRecord, 'id'>;

export function getShiftStatus({ start, end }: ShiftTimes, now: Date): ShiftStatus {
  if (end <= now) return ShiftStatus.Ended;
  if (start <= now) return ShiftStatus.Active;
  return ShiftStatus.Upcoming;
}

export function assertValidTimeRange({ start, end }: ShiftTimes): void {
  if (end <= start) {
    throw new ValidationError('End must be after start');
  }
  if (end.getTime() - start.getTime() > hoursToMilliseconds(MAX_SHIFT_DURATION_HOURS)) {
    throw new ValidationError(
      `A shift cannot be longer than ${MAX_SHIFT_DURATION_HOURS / 24} days`,
    );
  }
  if (!isWholeMinute(start) || !isWholeMinute(end)) {
    throw new ValidationError('Times must be whole minutes (no seconds)');
  }
}

export function assertCanCreate(times: ShiftTimes, now: Date): void {
  assertValidTimeRange(times);
  if (times.start < now) {
    throw new ValidationError('A shift cannot start in the past');
  }
}

/** Upcoming: any valid change. Active: only shorten the end. Ended: locked. */
export function assertCanUpdate(existing: ShiftRecord, next: ShiftChange, now: Date): void {
  switch (getShiftStatus(existing, now)) {
    case ShiftStatus.Ended:
      throw shiftEndedError();

    case ShiftStatus.Active:
      if (
        next.memberId !== existing.memberId ||
        next.start.getTime() !== existing.start.getTime()
      ) {
        throw new ConflictError(
          'SHIFT_IN_PROGRESS',
          'Only the end time of a shift in progress can be changed',
        );
      }
      if (next.end > existing.end) {
        throw new ValidationError('The end of a shift in progress can only be moved earlier');
      }
      if (next.end <= now) {
        throw new ValidationError('The end of a shift in progress must be in the future');
      }
      assertValidTimeRange(next);
      return;

    case ShiftStatus.Upcoming:
      assertCanCreate(next, now);
      return;
  }
}

export function assertCanDelete(existing: ShiftTimes, now: Date): void {
  if (getShiftStatus(existing, now) === ShiftStatus.Ended) throw shiftEndedError();
}

function isWholeMinute(time: Date): boolean {
  return time.getTime() % minutesToMilliseconds(1) === 0;
}

function shiftEndedError(): ConflictError {
  return new ConflictError('SHIFT_ENDED', 'A shift that has ended cannot be changed');
}
