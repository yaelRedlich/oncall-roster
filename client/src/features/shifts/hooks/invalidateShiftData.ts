import type { QueryClient } from '@tanstack/react-query';
import { teamMemberKeys } from '../../teamMembers/queryKeys';
import { shiftKeys } from '../queryKeys';

/** After a shift changes, every shift list and each member's next shift and count may be out of date. */
export function invalidateShiftData(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: shiftKeys.all }),
    queryClient.invalidateQueries({ queryKey: teamMemberKeys.all }),
  ]);
}
