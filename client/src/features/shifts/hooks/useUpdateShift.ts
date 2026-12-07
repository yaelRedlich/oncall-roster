import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateShift } from '../api';
import type { ShiftInput } from '../types';
import { invalidateShiftData } from './invalidateShiftData';

interface UpdateShiftVariables {
  shiftId: string;
  input: ShiftInput;
}

export function useUpdateShift() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ shiftId, input }: UpdateShiftVariables) => updateShift(shiftId, input),
    onSuccess: () => invalidateShiftData(queryClient),
  });
}
