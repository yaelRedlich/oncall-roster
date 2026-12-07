import * as shiftRepository from '../repositories/shift.repository';
import * as teamMemberRepository from '../repositories/teamMember.repository';
import type { TeamMemberDto } from '../types/teamMember';
import {
  toPaginatedResult,
  type PaginatedResult,
  type PaginationParams,
} from '../utils/pagination';

export async function listTeamMembers(
  pagination: PaginationParams,
): Promise<PaginatedResult<TeamMemberDto>> {
  const { items: members, total } = await teamMemberRepository.findActivePage(pagination);
  const summaries = await shiftRepository.findUpcomingSummaryByMember(
    members.map((member) => member.id),
    new Date(),
  );

  const data = members.map((member) => {
    const summary = summaries.get(member.id);
    return {
      ...member,
      nextShift: summary?.nextShift ?? null,
      upcomingShiftCount: summary?.upcomingShiftCount ?? 0,
    };
  });
  return toPaginatedResult(data, total, pagination);
}
