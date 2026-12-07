import type { ClientSession } from 'mongoose';
import { runInTransaction } from '../db/transaction';
import { ConflictError, NotFoundError } from '../errors/AppError';
import * as shiftRepository from '../repositories/shift.repository';
import * as teamMemberRepository from '../repositories/teamMember.repository';
import type {
  CreateShiftInput,
  ListShiftsQuery,
  ShiftRangeQuery,
  UpdateShiftInput,
} from '../schemas/shift.schemas';
import type { ShiftDto, ShiftTimes } from '../types/shift';
import { toPaginatedResult, type PaginatedResult } from '../utils/pagination';
import { assertCanCreate, assertCanDelete, assertCanUpdate } from './shiftRules';

export async function listShifts(query: ListShiftsQuery): Promise<PaginatedResult<ShiftDto>> {
  const { items, total } = await shiftRepository.findPage({ ...query, now: new Date() });
  return toPaginatedResult(items, total, query);
}

export function getCurrentShifts(): Promise<ShiftDto[]> {
  return shiftRepository.findActiveAt(new Date());
}

export function getShiftsInRange({ from, to }: ShiftRangeQuery): Promise<ShiftDto[]> {
  return shiftRepository.findOverlapping({ start: from, end: to });
}

export async function createShift(input: CreateShiftInput, createdBy: string): Promise<ShiftDto> {
  assertCanCreate(input, new Date());

  const shiftId = await runInTransaction(async (session) => {
    await lockMember(input.memberId, session);
    await assertNoOverlap(input, session);
    return shiftRepository.create({ ...input, createdBy }, session);
  });

  return getShiftDto(shiftId);
}

export async function updateShift(shiftId: string, changes: UpdateShiftInput): Promise<ShiftDto> {
  const now = new Date();

  await runInTransaction(async (session) => {
    const existing = await getShiftRecord(shiftId, session);
    const next = {
      memberId: changes.memberId ?? existing.memberId,
      start: changes.start ?? existing.start,
      end: changes.end ?? existing.end,
    };

    assertCanUpdate(existing, next, now);
    await lockMember(next.memberId, session);
    await assertNoOverlap({ ...next, excludeShiftId: shiftId }, session);
    await shiftRepository.update(shiftId, next, session);
  });

  return getShiftDto(shiftId);
}

export async function deleteShift(shiftId: string): Promise<void> {
  const existing = await getShiftRecord(shiftId);
  assertCanDelete(existing, new Date());
  await shiftRepository.deleteById(shiftId);
}

async function getShiftRecord(shiftId: string, session?: ClientSession) {
  const shift = await shiftRepository.findById(shiftId, session);
  if (!shift) throw new NotFoundError('Shift not found');
  return shift;
}

async function getShiftDto(shiftId: string): Promise<ShiftDto> {
  const shift = await shiftRepository.findDtoById(shiftId);
  if (!shift) throw new NotFoundError('Shift not found');
  return shift;
}

async function lockMember(memberId: string, session: ClientSession): Promise<void> {
  const isLocked = await teamMemberRepository.lockActiveMember(memberId, session);
  if (!isLocked) throw new NotFoundError('Team member not found');
}

async function assertNoOverlap(
  params: ShiftTimes & { memberId: string; excludeShiftId?: string },
  session: ClientSession,
): Promise<void> {
  if (await shiftRepository.hasOverlapForMember(params, session)) {
    throw new ConflictError(
      'SHIFT_OVERLAP',
      'This team member already has a shift that overlaps this time range',
    );
  }
}
