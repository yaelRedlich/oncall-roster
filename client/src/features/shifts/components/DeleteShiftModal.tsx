import { Button, Group, Modal, Text } from '@mantine/core';
import { formatShortDate, formatTimeRange } from '../../../lib/dates';
import { showError, showSuccess } from '../../../lib/notifications';
import { useDeleteShift } from '../hooks/useDeleteShift';
import type { Shift } from '../types';

interface DeleteShiftModalProps {
  /** The shift to delete; the modal is open while it is set. */
  shift: Shift | null;
  onClose: () => void;
}

export function DeleteShiftModal({ shift, onClose }: DeleteShiftModalProps) {
  const deleteShift = useDeleteShift();

  function handleConfirm() {
    if (!shift) return;
    deleteShift.mutate(shift.id, {
      onSuccess: () => {
        showSuccess('Shift deleted');
        onClose();
      },
      onError: (error) => showError(error, 'Could not delete the shift'),
    });
  }

  return (
    <Modal opened={shift !== null} onClose={onClose} title="Delete shift?" centered>
      {shift && (
        <Text fz="sm">
          {shift.member.name} · {formatShortDate(shift.start)},{' '}
          {formatTimeRange(shift.start, shift.end)}. This cannot be undone.
        </Text>
      )}
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onClose}>
          Cancel
        </Button>
        <Button color="red" onClick={handleConfirm} loading={deleteShift.isPending}>
          Delete
        </Button>
      </Group>
    </Modal>
  );
}
