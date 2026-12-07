import { Avatar, Box, Button, Paper, Stack, Text, type MantineColor } from '@mantine/core';
import { formatShortDate, formatTimeOnDay, formatTimeRange } from '../../../lib/dates';
import { getShiftStatus } from '../../shifts/shiftStatus';
import { ShiftStatus } from '../../shifts/types';
import type { NextShift, TeamMember } from '../types';
import { ContactLinks } from './ContactLinks';

const BANNER_HEIGHT = 64;
const AVATAR_SIZE = 68;

interface TeamMemberCardProps {
  member: TeamMember;
  onSeeAllShifts: (memberId: string) => void;
}

export function TeamMemberCard({ member, onSeeAllShifts }: TeamMemberCardProps) {
  return (
    <Paper
      withBorder
      radius="lg"
      style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      <Box h={BANNER_HEIGHT} bg="brand.9" />
      <Stack align="center" gap={4} px="md" mt={-AVATAR_SIZE / 2}>
        <Avatar
          name={member.name}
          color="brand"
          variant="light"
          size={AVATAR_SIZE}
          bg="brand.0"
          style={{ border: '4px solid var(--mantine-color-white)' }}
        />
        <Text fw={700} fz="lg" mt="xs" ta="center">
          {member.name}
        </Text>
        <Text fz="sm" c="dimmed" ta="center">
          {member.jobTitle}
        </Text>
      </Stack>
      <Stack gap="md" p="md" style={{ flex: 1 }}>
        <ContactLinks phone={member.phone} email={member.email} />
        <NextShiftBlock nextShift={member.nextShift} />
        <Box mt="auto">
          {member.upcomingShiftCount > 0 ? (
            <Button variant="light" fullWidth onClick={() => onSeeAllShifts(member.id)}>
              See all shifts ({member.upcomingShiftCount})
            </Button>
          ) : (
            <Text fz="sm" c="dimmed" ta="center" py={8}>
              No upcoming shifts
            </Text>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

/** The shift in progress, otherwise the next one, otherwise "Nothing scheduled". */
function NextShiftBlock({ nextShift }: { nextShift: NextShift | null }) {
  const now = new Date();
  const { label, text, color } = describeNextShift(nextShift, now);

  return (
    <Box bg={`${color}.0`} px="sm" py={10} style={{ borderRadius: 10 }}>
      <Text fz="xs" fw={600} tt="uppercase" c={`${color}.9`}>
        {label}
      </Text>
      <Text fz="sm" fw={600} c={`${color}.9`}>
        {text}
      </Text>
    </Box>
  );
}

function describeNextShift(
  nextShift: NextShift | null,
  now: Date,
): { label: string; text: string; color: MantineColor } {
  if (!nextShift) return { label: 'Next shift', text: 'Nothing scheduled', color: 'gray' };

  const { start, end } = nextShift;
  if (getShiftStatus(nextShift, now) === ShiftStatus.Active) {
    return { label: 'On call now', text: `Until ${formatTimeOnDay(end, now)}`, color: 'green' };
  }
  return {
    label: 'Next shift',
    text: `${formatShortDate(start)} · ${formatTimeRange(start, end)}`,
    color: 'blue',
  };
}
