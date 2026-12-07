import { useQuery } from '@tanstack/react-query';
import { fetchCurrentShifts } from '../api';
import { shiftKeys } from '../queryKeys';

export function useCurrentShifts() {
  return useQuery({
    queryKey: shiftKeys.current(),
    queryFn: ({ signal }) => fetchCurrentShifts(signal),
  });
}
