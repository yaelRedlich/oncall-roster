import { subHours } from 'date-fns';
import type { ClientSession, Types } from 'mongoose';
import { MAX_SHIFT_DURATION_HOURS, ShiftScope } from '../constants/shift';
import { ShiftModel } from '../models/shift.model';
import type { TeamMember } from '../models/teamMember.model';
import type { ShiftDto, ShiftRecord, ShiftTimes } from '../types/shift';
import { toSkip, type PaginationParams } from '../utils/pagination';

const MEMBER_FIELDS = 'name jobTitle email phone';

type PopulatedMember = Pick<TeamMember, 'name' | 'jobTitle' | 'email' | 'phone'> & {
  _id: Types.ObjectId;
};

interface PopulatedShift {
  _id: Types.ObjectId;
  start: Date;
  end: Date;
  memberId: PopulatedMember | null;
}

interface FindPageParams extends PaginationParams {
  scope: ShiftScope;
  memberId?: string;
  now: Date;
}

interface OverlapParams extends ShiftTimes {
  memberId: string;
  excludeShiftId?: string;
}

/**
 * A shift lasts at most MAX_SHIFT_DURATION_HOURS, so any shift that is still running at `time`
 * started after this bound. Used as a lower limit to keep index scans small.
 */
function startedAfterBound(time: Date): Date {
  return subHours(time, MAX_SHIFT_DURATION_HOURS);
}

function overlapsRangeFilter({ start, end }: ShiftTimes) {
  return { start: { $gt: startedAfterBound(start), $lt: end }, end: { $gt: start } };
}

function findPopulated(filter: object) {
  return ShiftModel.find(filter)
    .sort({ start: 1, _id: 1 })
    .populate<{ memberId: PopulatedMember | null }>('memberId', MEMBER_FIELDS);
}

export async function findPage({ scope, memberId, now, ...pagination }: FindPageParams) {
  const filter = {
    ...(memberId && { memberId }),
    ...(scope === ShiftScope.Upcoming && {
      start: { $gt: startedAfterBound(now) },
      end: { $gt: now },
    }),
  };

  const [shifts, total] = await Promise.all([
    findPopulated(filter).skip(toSkip(pagination)).limit(pagination.limit).lean(),
    ShiftModel.countDocuments(filter),
  ]);
  return { items: shifts.map(toShiftDto), total };
}

export async function findActiveAt(time: Date): Promise<ShiftDto[]> {
  const shifts = await findPopulated({
    start: { $gt: startedAfterBound(time), $lte: time },
    end: { $gt: time },
  }).lean();
  return shifts.map(toShiftDto);
}

export async function findOverlapping(range: ShiftTimes): Promise<ShiftDto[]> {
  const shifts = await findPopulated(overlapsRangeFilter(range)).lean();
  return shifts.map(toShiftDto);
}

export async function findDtoById(shiftId: string): Promise<ShiftDto | null> {
  const [shift] = await findPopulated({ _id: shiftId }).lean();
  return shift ? toShiftDto(shift) : null;
}

export async function findById(
  shiftId: string,
  session?: ClientSession,
): Promise<ShiftRecord | null> {
  const shift = await ShiftModel.findById(shiftId)
    .session(session ?? null)
    .lean();
  return (
    shift && {
      id: shift._id.toString(),
      memberId: shift.memberId.toString(),
      start: shift.start,
      end: shift.end,
    }
  );
}

export async function hasOverlapForMember(
  { memberId, excludeShiftId, ...times }: OverlapParams,
  session: ClientSession,
): Promise<boolean> {
  const existing = await ShiftModel.exists({
    memberId,
    ...overlapsRangeFilter(times),
    ...(excludeShiftId && { _id: { $ne: excludeShiftId } }),
  }).session(session);
  return existing !== null;
}

export async function create(
  shift: Omit<ShiftRecord, 'id'> & { createdBy: string },
  session: ClientSession,
): Promise<string> {
  const created = await new ShiftModel(shift).save({ session });
  return created._id.toString();
}

export async function update(
  shiftId: string,
  changes: Omit<ShiftRecord, 'id'>,
  session: ClientSession,
): Promise<void> {
  await ShiftModel.updateOne({ _id: shiftId }, changes, { session });
}

export async function deleteById(shiftId: string): Promise<void> {
  await ShiftModel.deleteOne({ _id: shiftId });
}

function toShiftDto({ _id, start, end, memberId: member }: PopulatedShift): ShiftDto {
  if (!member) throw new Error(`Shift ${_id.toString()} references a missing team member`);

  return {
    id: _id.toString(),
    start,
    end,
    member: {
      id: member._id.toString(),
      name: member.name,
      jobTitle: member.jobTitle,
      email: member.email,
      phone: member.phone,
    },
  };
}
