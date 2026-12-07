import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteShift } from '../api';
import { invalidateShiftData } from './invalidateShiftData';

export function useDeleteShift() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteShift,
    onSuccess: () => invalidateShiftData(queryClient),
  });
}
