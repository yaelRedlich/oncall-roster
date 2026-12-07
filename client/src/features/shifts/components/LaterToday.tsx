import { Paper, Skeleton, Stack, Text } from '@mantine/core';
import { ErrorState } from '../../../components/ErrorState';
import { formatTimeRange } from '../../../lib/dates';
import { MemberIdentity } from '../../teamMembers/components/MemberIdentity';
import { useTodayShifts } from '../hooks/useTodayShifts';

export function LaterToday() {
  const { data, isPending, isError, error, refetch } = useTodayShifts();
  const now = new Date();
  const laterShifts = data?.filter(({ start }) => start > now) ?? [];

  function renderContent() {
    if (isPending) return <Skeleton h={40} radius="md" />;
    if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
    if (laterShifts.length === 0) {
      return (
        <Text fz="sm" c="dimmed">
          Nothing else scheduled today
        </Text>
      );
    }
    return laterShifts.map(({ id, start, end, member }) => (
      <MemberIdentity
        key={id}
        name={member.name}
        details={`${formatTimeRange(start, end)} · ${member.jobTitle}`}
        color="blue"
      />
    ));
  }

  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Text component="h2" m={0} fz="sm" fw={600} c="dimmed" tt="uppercase">
          Later today
        </Text>
        {renderContent()}
      </Stack>
    </Paper>
  );
}
