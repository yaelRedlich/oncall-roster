import { useForm } from '@mantine/form';
import {
  getDefaultFormValues,
  getFormDuration,
  shiftFormValidation,
  shiftToFormValues,
  toShiftInput,
  type ShiftFormValues,
} from '../shiftForm';
import type { Shift, ShiftInput } from '../types';

/** Form for a new shift, or for editing `shift` when it is given. */
export function useShiftForm(shift?: Shift) {
  const form = useForm<ShiftFormValues, (values: ShiftFormValues) => ShiftInput>({
    initialValues: shift ? shiftToFormValues(shift) : getDefaultFormValues(new Date()),
    validate: shiftFormValidation,
    transformValues: toShiftInput,
  });

  return { form, duration: getFormDuration(form.values) };
}
