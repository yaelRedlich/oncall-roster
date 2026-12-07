import { subHours } from 'date-fns';
import { Types, type ClientSession } from 'mongoose';
import { MAX_SHIFT_DURATION_HOURS, ShiftScope } from '../constants/shift';
import { ShiftModel } from '../models/shift.model';
import type { ShiftDto, ShiftRecord, ShiftTimes } from '../types/shift';
import type { UpcomingShiftsSummary } from '../types/teamMember';
import { toSkip, type PaginationParams } from '../utils/pagination';
import {
  MEMBER_SUMMARY_FIELDS,
  toTeamMemberSummary,
  type TeamMemberSummaryDocument,
} from './teamMember.repository';

interface PopulatedShift {
  _id: Types.ObjectId;
  start: Date;
  end: Date;
  memberId: TeamMemberSummaryDocument | null;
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
    .populate<{ memberId: TeamMemberSummaryDocument | null }>('memberId', MEMBER_SUMMARY_FIELDS);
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

/**
 * For each member: the next shift (in progress, else earliest upcoming) and how many shifts
 * have not ended yet. Returns a map keyed by member id; members with no such shift are absent.
 */
export async function findUpcomingSummaryByMember(
  memberIds: string[],
  now: Date,
): Promise<Map<string, UpcomingShiftsSummary>> {
  const summaries = await ShiftModel.aggregate<{
    _id: Types.ObjectId;
    shiftId: Types.ObjectId;
    start: Date;
    end: Date;
    count: number;
  }>([
    {
      $match: {
        memberId: { $in: memberIds.map((id) => new Types.ObjectId(id)) },
        start: { $gt: startedAfterBound(now) },
        end: { $gt: now },
      },
    },
    { $sort: { start: 1 } },
    {
      $group: {
        _id: '$memberId',
        shiftId: { $first: '$_id' },
        start: { $first: '$start' },
        end: { $first: '$end' },
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map(
    summaries.map(({ _id, shiftId, start, end, count }) => [
      _id.toString(),
      { nextShift: { id: shiftId.toString(), start, end }, upcomingShiftCount: count },
    ]),
  );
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
  return { id: _id.toString(), start, end, member: toTeamMemberSummary(member) };
}
