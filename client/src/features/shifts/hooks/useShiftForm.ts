import { useForm } from '@mantine/form';
import {
  getDefaultFormValues,
  getFormDuration,
  shiftFormValidation,
  toShiftInput,
  type ShiftFormValues,
} from '../shiftForm';
import type { ShiftInput } from '../types';

export function useShiftForm() {
  const form = useForm<ShiftFormValues, (values: ShiftFormValues) => ShiftInput>({
    initialValues: getDefaultFormValues(new Date()),
    validate: shiftFormValidation,
    transformValues: toShiftInput,
  });

  return { form, duration: getFormDuration(form.values) };
}
