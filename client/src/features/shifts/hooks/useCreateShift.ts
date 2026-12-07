import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createShift } from '../api';
import { invalidateShiftData } from './invalidateShiftData';

export function useCreateShift() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createShift,
    onSuccess: () => invalidateShiftData(queryClient),
  });
}
