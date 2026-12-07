import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { PaginationParams } from '../../../api/types';
import { fetchTeamMembers } from '../api';
import { teamMemberKeys } from '../queryKeys';

export function useTeamMembers(params: PaginationParams) {
  return useQuery({
    queryKey: teamMemberKeys.list(params),
    queryFn: ({ signal }) => fetchTeamMembers(params, signal),
    placeholderData: keepPreviousData,
  });
}
