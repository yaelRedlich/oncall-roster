import { Button, Group, Modal, Select, Stack, Text } from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import { PICKER_DISPLAY_FORMAT } from '../../../lib/dates';
import { showError, showSuccess } from '../../../lib/notifications';
import { useTeamMemberOptions } from '../../teamMembers/hooks/useTeamMemberOptions';
import { useCreateShift } from '../hooks/useCreateShift';
import { useShiftForm } from '../hooks/useShiftForm';
import type { ShiftInput } from '../types';

interface ShiftFormModalProps {
  opened: boolean;
  onClose: () => void;
}

export function ShiftFormModal({ opened, onClose }: ShiftFormModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title="Add shift" centered>
      <ShiftForm onDone={onClose} />
    </Modal>
  );
}

/** Mounted each time the modal opens, so the form always starts from fresh defaults. */
function ShiftForm({ onDone }: { onDone: () => void }) {
  const { form, duration } = useShiftForm();
  const createShift = useCreateShift();
  const { options: memberOptions, isError: membersFailed } = useTeamMemberOptions();

  function handleSubmit(input: ShiftInput) {
    createShift.mutate(input, {
      onSuccess: () => {
        showSuccess('Shift created');
        onDone();
      },
      onError: (error) => showError(error, 'Could not create the shift'),
    });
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
          <Button type="submit" loading={createShift.isPending}>
            Add shift
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
