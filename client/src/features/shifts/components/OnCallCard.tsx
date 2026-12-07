import { Group, Paper, Stack, Text } from '@mantine/core';
import { formatDuration, formatTimeOnDay } from '../../../lib/dates';
import { ContactLinks } from '../../teamMembers/components/ContactLinks';
import { MemberIdentity } from '../../teamMembers/components/MemberIdentity';
import type { Shift } from '../types';

export function OnCallCard({ shift, now }: { shift: Shift; now: Date }) {
  const { member, end } = shift;

  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="md">
        <MemberIdentity name={member.name} details={member.jobTitle} size="lg" />
        <Group justify="space-between" bg="green.0" px="sm" py={10} style={{ borderRadius: 10 }}>
          <Text fz="sm" fw={600} c="green.9">
            Until {formatTimeOnDay(end, now)}
          </Text>
          <Text fz="sm" c="green.9">
            {formatDuration(now, end)} left
          </Text>
        </Group>
        <ContactLinks phone={member.phone} email={member.email} />
      </Stack>
    </Paper>
  );
}
