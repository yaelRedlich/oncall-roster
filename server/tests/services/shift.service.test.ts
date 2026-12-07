import { addHours } from 'date-fns';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundError, ValidationError } from '../../src/errors/AppError';
import * as shiftRepository from '../../src/repositories/shift.repository';
import * as teamMemberRepository from '../../src/repositories/teamMember.repository';
import * as shiftService from '../../src/services/shift.service';
import type { ShiftDto, ShiftRecord } from '../../src/types/shift';

vi.mock('../../src/repositories/shift.repository');
vi.mock('../../src/repositories/teamMember.repository');
vi.mock('../../src/db/transaction', () => ({
  runInTransaction: (work: (session: object) => Promise<unknown>) => work({}),
}));

const NOW = new Date('2026-12-06T12:00:00Z');
const SHIFT_ID = '6754b9b2c3d4e5f6a7b8c9d0';
const MEMBER_ID = '6754c3b2c3d4e5f6a7b8c9d0';
const USER_ID = '6754a1b2c3d4e5f6a7b8c9d0';

const input = { memberId: MEMBER_ID, start: addHours(NOW, 2), end: addHours(NOW, 10) };

const shiftDto: ShiftDto = {
  id: SHIFT_ID,
  start: input.start,
  end: input.end,
  member: {
    id: MEMBER_ID,
    name: 'Dana',
    jobTitle: 'Engineer',
    email: 'd@example.com',
    phone: '050',
  },
};

function shiftRecord(startOffsetHours: number, durationHours: number): ShiftRecord {
  const start = addHours(NOW, startOffsetHours);
  return { id: SHIFT_ID, memberId: MEMBER_ID, start, end: addHours(start, durationHours) };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.resetAllMocks();

  vi.mocked(teamMemberRepository.lockActiveMember).mockResolvedValue(true);
  vi.mocked(shiftRepository.hasOverlapForMember).mockResolvedValue(false);
  vi.mocked(shiftRepository.create).mockResolvedValue(SHIFT_ID);
  vi.mocked(shiftRepository.findDtoById).mockResolvedValue(shiftDto);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createShift', () => {
  it('creates the shift and returns it', async () => {
    await expect(shiftService.createShift(input, USER_ID)).resolves.toEqual(shiftDto);
    expect(shiftRepository.create).toHaveBeenCalledWith({ ...input, createdBy: USER_ID }, {});
  });

  it('rejects an unknown or inactive team member', async () => {
    vi.mocked(teamMemberRepository.lockActiveMember).mockResolvedValue(false);

    await expect(shiftService.createShift(input, USER_ID)).rejects.toThrow(NotFoundError);
    expect(shiftRepository.create).not.toHaveBeenCalled();
  });

  it('rejects an overlapping shift', async () => {
    vi.mocked(shiftRepository.hasOverlapForMember).mockResolvedValue(true);

    await expect(shiftService.createShift(input, USER_ID)).rejects.toMatchObject({
      code: 'SHIFT_OVERLAP',
    });
    expect(shiftRepository.create).not.toHaveBeenCalled();
  });

  it('rejects invalid times before touching the database', async () => {
    const pastInput = { ...input, start: addHours(NOW, -1) };

    await expect(shiftService.createShift(pastInput, USER_ID)).rejects.toThrow(ValidationError);
    expect(teamMemberRepository.lockActiveMember).not.toHaveBeenCalled();
  });
});

describe('updateShift', () => {
  it('rejects a shift that does not exist', async () => {
    vi.mocked(shiftRepository.findById).mockResolvedValue(null);

    await expect(shiftService.updateShift(SHIFT_ID, { end: input.end })).rejects.toThrow(
      NotFoundError,
    );
  });

  it('merges the changes and excludes the shift itself from the overlap check', async () => {
    const existing = shiftRecord(2, 8);
    vi.mocked(shiftRepository.findById).mockResolvedValue(existing);
    const newEnd = addHours(existing.start, 6);

    await shiftService.updateShift(SHIFT_ID, { end: newEnd });

    expect(shiftRepository.hasOverlapForMember).toHaveBeenCalledWith(
      { memberId: MEMBER_ID, start: existing.start, end: newEnd, excludeShiftId: SHIFT_ID },
      {},
    );
    expect(shiftRepository.update).toHaveBeenCalledWith(
      SHIFT_ID,
      { memberId: MEMBER_ID, start: existing.start, end: newEnd },
      {},
    );
  });
});

describe('deleteShift', () => {
  it('deletes an upcoming shift', async () => {
    vi.mocked(shiftRepository.findById).mockResolvedValue(shiftRecord(2, 8));

    await shiftService.deleteShift(SHIFT_ID);
    expect(shiftRepository.deleteById).toHaveBeenCalledWith(SHIFT_ID);
  });

  it('rejects deleting a shift that has ended', async () => {
    vi.mocked(shiftRepository.findById).mockResolvedValue(shiftRecord(-10, 4));

    await expect(shiftService.deleteShift(SHIFT_ID)).rejects.toMatchObject({ code: 'SHIFT_ENDED' });
    expect(shiftRepository.deleteById).not.toHaveBeenCalled();
  });
});
