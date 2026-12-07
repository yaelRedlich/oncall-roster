import { Box, Group, Paper, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { formatLongDateTime } from '../../../lib/dates';
import { useCurrentShifts } from '../hooks/useCurrentShifts';
import { LaterToday } from './LaterToday';
import { OnCallCard } from './OnCallCard';

const TITLE_ID = 'on-call-now-title';
const LOADING_CARD_COUNT = 2;

export function OnCallNow() {
  const { data, isPending, isError, error, refetch } = useCurrentShifts();
  const now = new Date();

  function renderCards() {
    if (isPending) {
      return Array.from({ length: LOADING_CARD_COUNT }, (_, index) => (
        <Skeleton key={index} h={190} radius="lg" />
      ));
    }
    if (isError) return null;
    if (data.length === 0) {
      return (
        <Paper withBorder radius="lg" p="lg">
          <EmptyState message="No one is on call right now" />
        </Paper>
      );
    }
    return data.map((shift) => <OnCallCard key={shift.id} shift={shift} now={now} />);
  }

  return (
    <Stack component="section" gap="md" aria-labelledby={TITLE_ID}>
      <Group justify="space-between" align="baseline">
        <Group gap="sm">
          <Box
            w={10}
            h={10}
            bg="green.7"
            style={{ borderRadius: '50%', boxShadow: '0 0 0 4px var(--mantine-color-green-1)' }}
          />
          <Title id={TITLE_ID} order={1} fz={24}>
            On call now
          </Title>
        </Group>
        <Text fz="sm" c="dimmed">
          {formatLongDateTime(now)}
        </Text>
      </Group>
      {isError && <ErrorState error={error} onRetry={() => void refetch()} />}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
        {renderCards()}
        <LaterToday />
      </SimpleGrid>
    </Stack>
  );
}
