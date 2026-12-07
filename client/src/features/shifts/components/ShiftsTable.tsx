import { Button, Group, Stack, Table, Text, VisuallyHidden } from '@mantine/core';
import { formatDuration, formatShortDate, formatTimeRange } from '../../../lib/dates';
import { ContactLinks } from '../../teamMembers/components/ContactLinks';
import { MemberIdentity } from '../../teamMembers/components/MemberIdentity';
import { getShiftStatus } from '../shiftStatus';
import { ShiftStatus, type Shift } from '../types';
import { StatusBadge } from './StatusBadge';

const COLUMNS = ['Team member', 'Contact', 'When', 'Status'];

export interface ShiftActions {
  onEdit: (shift: Shift) => void;
  onDelete: (shift: Shift) => void;
}

interface ShiftsTableProps {
  shifts: Shift[];
  /** Shows the actions column; passed for admins only. */
  actions?: ShiftActions;
}

export function ShiftsTable({ shifts, actions }: ShiftsTableProps) {
  const now = new Date();

  return (
    <Table.ScrollContainer minWidth={760}>
      <Table verticalSpacing="sm" horizontalSpacing="lg" highlightOnHover>
        <Table.Thead bg="gray.0">
          <Table.Tr>
            {COLUMNS.map((column) => (
              <Table.Th key={column} fz="xs" c="dimmed" tt="uppercase">
                {column}
              </Table.Th>
            ))}
            {actions && (
              <Table.Th>
                <VisuallyHidden>Actions</VisuallyHidden>
              </Table.Th>
            )}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {shifts.map((shift) => {
            const { id, start, end, member } = shift;
            const status = getShiftStatus(shift, now);

            return (
              <Table.Tr key={id}>
                <Table.Td>
                  <MemberIdentity name={member.name} details={member.jobTitle} />
                </Table.Td>
                <Table.Td>
                  <ContactLinks phone={member.phone} email={member.email} />
                </Table.Td>
                <Table.Td>
                  <Stack gap={2}>
                    <Text fz="sm" fw={500}>
                      {formatShortDate(start)}
                    </Text>
                    <Text fz="sm" c="dimmed">
                      {formatTimeRange(start, end)} · {formatDuration(start, end)}
                    </Text>
                  </Stack>
                </Table.Td>
                <Table.Td>
                  <StatusBadge status={status} />
                </Table.Td>
                {actions && (
                  <Table.Td>
                    {status !== ShiftStatus.Ended && (
                      <Group gap="xs" justify="flex-end" wrap="nowrap">
                        <Button variant="subtle" size="xs" onClick={() => actions.onEdit(shift)}>
                          Edit
                        </Button>
                        <Button
                          variant="subtle"
                          color="red"
                          size="xs"
                          onClick={() => actions.onDelete(shift)}
                        >
                          Delete
                        </Button>
                      </Group>
                    )}
                  </Table.Td>
                )}
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
