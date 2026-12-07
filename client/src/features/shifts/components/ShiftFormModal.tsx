import { Button, Group, Modal, Select, Stack, Text } from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import { PICKER_DISPLAY_FORMAT } from '../../../lib/dates';
import { showError, showSuccess } from '../../../lib/notifications';
import { useTeamMemberOptions } from '../../teamMembers/hooks/useTeamMemberOptions';
import { useCreateShift } from '../hooks/useCreateShift';
import { useShiftForm } from '../hooks/useShiftForm';
import { useUpdateShift } from '../hooks/useUpdateShift';
import type { Shift, ShiftInput } from '../types';

const TEXTS = {
  add: {
    title: 'Add shift',
    submit: 'Add shift',
    success: 'Shift created',
    error: 'Could not create the shift',
  },
  edit: {
    title: 'Edit shift',
    submit: 'Save',
    success: 'Shift updated',
    error: 'Could not update the shift',
  },
} as const;

interface ShiftFormModalProps {
  opened: boolean;
  /** The shift to edit; without it the modal adds a new shift. */
  shift?: Shift;
  onClose: () => void;
}

export function ShiftFormModal({ opened, shift, onClose }: ShiftFormModalProps) {
  const texts = shift ? TEXTS.edit : TEXTS.add;

  return (
    <Modal opened={opened} onClose={onClose} title={texts.title} centered>
      <ShiftForm shift={shift} texts={texts} onDone={onClose} />
    </Modal>
  );
}

interface ShiftFormProps {
  shift?: Shift;
  texts: (typeof TEXTS)[keyof typeof TEXTS];
  onDone: () => void;
}

/** Mounted each time the modal opens, so the form always starts from fresh values. */
function ShiftForm({ shift, texts, onDone }: ShiftFormProps) {
  const { form, duration } = useShiftForm(shift);
  const createShift = useCreateShift();
  const updateShift = useUpdateShift();
  const { options: memberOptions, isError: membersFailed } = useTeamMemberOptions();

  function handleSubmit(input: ShiftInput) {
    const callbacks = {
      onSuccess: () => {
        showSuccess(texts.success);
        onDone();
      },
      onError: (error: Error) => showError(error, texts.error),
    };

    if (shift) updateShift.mutate({ shiftId: shift.id, input }, callbacks);
    else createShift.mutate(input, callbacks);
  }

  return (
    <form onSubmit={form.onSubmit(handleSubmit)} noValidate>
      <Stack gap="md">
        <Select
          label="Team member"
          placeholder={membersFailed ? 'Could not load team members' : 'Choose a team member'}
          data={memberOptions}
          searchable
          withAsterisk
          {...form.getInputProps('memberId')}
        />
        <DateTimePicker
          label="Start"
          valueFormat={PICKER_DISPLAY_FORMAT}
          withAsterisk
          {...form.getInputProps('start')}
        />
        <DateTimePicker
          label="End"
          valueFormat={PICKER_DISPLAY_FORMAT}
          withAsterisk
          {...form.getInputProps('end')}
        />
        {duration && (
          <Text fz="sm" c="dimmed">
            Duration: {duration}
          </Text>
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={createShift.isPending || updateShift.isPending}>
            {texts.submit}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
