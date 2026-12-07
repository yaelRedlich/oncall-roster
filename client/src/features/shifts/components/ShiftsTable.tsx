import { Stack, Table, Text } from '@mantine/core';
import { formatDuration, formatShortDate, formatTimeRange } from '../../../lib/dates';
import { ContactLinks } from '../../teamMembers/components/ContactLinks';
import { MemberIdentity } from '../../teamMembers/components/MemberIdentity';
import { getShiftStatus } from '../shiftStatus';
import type { Shift } from '../types';
import { StatusBadge } from './StatusBadge';

const COLUMNS = ['Team member', 'Contact', 'When', 'Status'];

export function ShiftsTable({ shifts }: { shifts: Shift[] }) {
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
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {shifts.map(({ id, start, end, member }) => (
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
                <StatusBadge status={getShiftStatus({ start, end }, now)} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
