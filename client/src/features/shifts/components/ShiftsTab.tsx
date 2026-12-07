import { Box, Center, Group, Loader } from '@mantine/core';
import { useEffect } from 'react';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { PaginationFooter } from '../../../components/PaginationFooter';
import { PAGE_SIZE } from '../../../constants/pagination';
import { useShiftsList } from '../hooks/useShiftsList';
import { ShiftScope } from '../types';
import { ShiftFilters } from './ShiftFilters';
import { ShiftsTable } from './ShiftsTable';

const EMPTY_MESSAGES: Record<ShiftScope, string> = {
  [ShiftScope.Upcoming]: 'No upcoming shifts',
  [ShiftScope.All]: 'No shifts yet',
};

interface ShiftsTabProps {
  scope: ShiftScope;
  memberId?: string;
  page: number;
  onScopeChange: (scope: ShiftScope) => void;
  onMemberChange: (memberId?: string) => void;
  onPageChange: (page: number) => void;
}

export function ShiftsTab({
  scope,
  memberId,
  page,
  onScopeChange,
  onMemberChange,
  onPageChange,
}: ShiftsTabProps) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useShiftsList({
    page,
    limit: PAGE_SIZE,
    scope,
    memberId,
  });

  // A page past the end (e.g. from an old link) moves to the last page.
  const totalPages = data?.pagination.totalPages ?? 0;
  useEffect(() => {
    if (totalPages > 0 && page > totalPages) onPageChange(totalPages);
  }, [page, totalPages, onPageChange]);

  function renderContent() {
    if (isPending) {
      return (
        <Center py="xl">
          <Loader aria-label="Loading shifts" />
        </Center>
      );
    }
    if (isError) {
      return (
        <Box px="lg" pb="lg">
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Box>
      );
    }
    if (data.data.length === 0) return <EmptyState message={EMPTY_MESSAGES[scope]} />;

    return (
      <Box opacity={isPlaceholderData ? 0.6 : 1}>
        <ShiftsTable shifts={data.data} />
        <PaginationFooter pageInfo={data.pagination} onPageChange={onPageChange} />
      </Box>
    );
  }

  return (
    <>
      <Group justify="space-between" px="lg" py="md">
        <ShiftFilters
          scope={scope}
          memberId={memberId}
          onScopeChange={onScopeChange}
          onMemberChange={onMemberChange}
        />
      </Group>
      {renderContent()}
    </>
  );
}
