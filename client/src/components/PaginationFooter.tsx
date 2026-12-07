import { Group, Pagination, Text } from '@mantine/core';
import type { PageInfo } from '../api/types';

interface PaginationFooterProps {
  pageInfo: PageInfo;
  onPageChange: (page: number) => void;
}

export function PaginationFooter({ pageInfo, onPageChange }: PaginationFooterProps) {
  const { page, limit, total, totalPages } = pageInfo;
  const firstRow = (page - 1) * limit + 1;
  const lastRow = Math.min(page * limit, total);

  return (
    <Group
      justify="space-between"
      px="lg"
      py="sm"
      style={{ borderTop: '1px solid var(--mantine-color-gray-2)' }}
    >
      <Text fz="sm" c="dimmed">
        Showing {firstRow}–{lastRow} of {total}
      </Text>
      {totalPages > 1 && (
        <Pagination size="sm" total={totalPages} value={page} onChange={onPageChange} />
      )}
    </Group>
  );
}
