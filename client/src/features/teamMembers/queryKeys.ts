import type { PaginationParams } from '../../api/types';

export const teamMemberKeys = {
  all: ['teamMembers'] as const,
  list: (params: PaginationParams) => [...teamMemberKeys.all, params] as const,
};
