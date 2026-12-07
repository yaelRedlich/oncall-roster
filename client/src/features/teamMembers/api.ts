import { ApiEndpoint } from '../../api/endpoints';
import { httpClient } from '../../api/httpClient';
import {
  parseIsoTimes,
  type Paginated,
  type PaginationParams,
  type WithIsoTimes,
} from '../../api/types';
import type { NextShift, TeamMember } from './types';

type TeamMemberResponse = Omit<TeamMember, 'nextShift'> & {
  nextShift: WithIsoTimes<NextShift> | null;
};

export async function fetchTeamMembers(
  params: PaginationParams,
  signal?: AbortSignal,
): Promise<Paginated<TeamMember>> {
  const response = await httpClient<Paginated<TeamMemberResponse>>(ApiEndpoint.teamMembers.list, {
    query: { ...params },
    signal,
  });
  return {
    ...response,
    data: response.data.map((member) => ({
      ...member,
      nextShift: member.nextShift && parseIsoTimes<NextShift>(member.nextShift),
    })),
  };
}
