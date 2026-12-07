import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchShifts } from '../api';
import { shiftKeys } from '../queryKeys';
import type { ShiftListParams } from '../types';

export function useShiftsList(params: ShiftListParams) {
  return useQuery({
    queryKey: shiftKeys.list(params),
    queryFn: ({ signal }) => fetchShifts(params, signal),
    placeholderData: keepPreviousData,
  });
}
