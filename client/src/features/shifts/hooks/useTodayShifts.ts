import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { getLocalDayRange } from '../../../lib/dates';
import { fetchShiftsInRange } from '../api';
import { shiftKeys } from '../queryKeys';

/** Shifts that overlap today in the browser's time zone. */
export function useTodayShifts() {
  const [today] = useState(() => getLocalDayRange(new Date()));

  return useQuery({
    queryKey: shiftKeys.range(today),
    queryFn: ({ signal }) => fetchShiftsInRange(today, signal),
  });
}
