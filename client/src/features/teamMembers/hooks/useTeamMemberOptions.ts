import { MAX_PAGE_SIZE } from '../../../constants/pagination';
import { useTeamMembers } from './useTeamMembers';

/** All team members as `{ value, label }` options for a select. */
export function useTeamMemberOptions() {
  const { data, isError } = useTeamMembers({ page: 1, limit: MAX_PAGE_SIZE });
  const options = data?.data.map(({ id, name }) => ({ value: id, label: name })) ?? [];
  return { options, isError };
}
