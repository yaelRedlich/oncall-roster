import type { ClientSession, Types } from 'mongoose';
import { TeamMemberModel, type TeamMember } from '../models/teamMember.model';
import type { TeamMemberSummary } from '../types/teamMember';
import { toSkip, type PaginationParams } from '../utils/pagination';

/** Fields returned to clients; also used when shifts populate their member. */
export const MEMBER_SUMMARY_FIELDS = 'name jobTitle email phone';

export type TeamMemberSummaryDocument = Pick<
  TeamMember,
  'name' | 'jobTitle' | 'email' | 'phone'
> & {
  _id: Types.ObjectId;
};

export function toTeamMemberSummary(member: TeamMemberSummaryDocument): TeamMemberSummary {
  return {
    id: member._id.toString(),
    name: member.name,
    jobTitle: member.jobTitle,
    email: member.email,
    phone: member.phone,
  };
}

export async function findActivePage(pagination: PaginationParams) {
  const filter = { isActive: true };

  const [members, total] = await Promise.all([
    TeamMemberModel.find(filter)
      .sort({ name: 1, _id: 1 })
      .skip(toSkip(pagination))
      .limit(pagination.limit)
      .select(MEMBER_SUMMARY_FIELDS)
      .lean(),
    TeamMemberModel.countDocuments(filter),
  ]);
  return { items: members.map(toTeamMemberSummary), total };
}

/**
 * Writes to the member document inside the transaction, so concurrent shift changes
 * for the same member conflict. Returns false if the member does not exist or is inactive.
 */
export async function lockActiveMember(memberId: string, session: ClientSession): Promise<boolean> {
  const result = await TeamMemberModel.updateOne(
    { _id: memberId, isActive: true },
    { $inc: { shiftLock: 1 } },
    { session },
  );
  return result.matchedCount === 1;
}
