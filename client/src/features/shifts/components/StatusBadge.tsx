import { Badge, type MantineColor } from '@mantine/core';
import { ShiftStatus } from '../types';

const STATUS_BADGES: Record<ShiftStatus, { label: string; color: MantineColor }> = {
  [ShiftStatus.Upcoming]: { label: 'Upcoming', color: 'blue' },
  [ShiftStatus.Active]: { label: 'On call now', color: 'green' },
  [ShiftStatus.Ended]: { label: 'Ended', color: 'gray' },
};

export function StatusBadge({ status }: { status: ShiftStatus }) {
  const { label, color } = STATUS_BADGES[status];
  return (
    <Badge variant="light" color={color} tt="none">
      {label}
    </Badge>
  );
}
