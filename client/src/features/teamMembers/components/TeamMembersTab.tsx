import { Box, Center, Loader, SimpleGrid } from '@mantine/core';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { PaginationFooter } from '../../../components/PaginationFooter';
import { PAGE_SIZE } from '../../../constants/pagination';
import { useClampPage } from '../../../lib/useClampPage';
import { useTeamMembers } from '../hooks/useTeamMembers';
import { TeamMemberCard } from './TeamMemberCard';

interface TeamMembersTabProps {
  page: number;
  onPageChange: (page: number) => void;
  onSeeAllShifts: (memberId: string) => void;
}

export function TeamMembersTab({ page, onPageChange, onSeeAllShifts }: TeamMembersTabProps) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useTeamMembers({
    page,
    limit: PAGE_SIZE,
  });
  useClampPage(page, data?.pagination.totalPages, onPageChange);

  if (isPending) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading team members" />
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
  if (data.data.length === 0) return <EmptyState message="No team members yet" />;

  return (
    <Box opacity={isPlaceholderData ? 0.6 : 1}>
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing="lg" p="lg">
        {data.data.map((member) => (
          <TeamMemberCard key={member.id} member={member} onSeeAllShifts={onSeeAllShifts} />
        ))}
      </SimpleGrid>
      <PaginationFooter pageInfo={data.pagination} onPageChange={onPageChange} />
    </Box>
  );
}
