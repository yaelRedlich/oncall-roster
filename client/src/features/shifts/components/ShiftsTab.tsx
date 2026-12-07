import { Box, Center, Loader } from '@mantine/core';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { PAGE_SIZE } from '../../../constants/pagination';
import { useShiftsList } from '../hooks/useShiftsList';
import { ShiftScope, type ShiftListParams } from '../types';
import { ShiftsTable } from './ShiftsTable';

const LIST_PARAMS: ShiftListParams = { page: 1, limit: PAGE_SIZE, scope: ShiftScope.Upcoming };

export function ShiftsTab() {
  const { data, isPending, isError, error, refetch } = useShiftsList(LIST_PARAMS);

  if (isPending) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading shifts" />
      </Center>
    );
  }
  if (isError) {
    return (
      <Box p="lg">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Box>
    );
  }
  if (data.data.length === 0) return <EmptyState message="No upcoming shifts" />;

  return <ShiftsTable shifts={data.data} />;
}
