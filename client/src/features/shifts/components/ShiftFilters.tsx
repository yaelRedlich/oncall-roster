import { Group, SegmentedControl, Select } from '@mantine/core';
import { MAX_PAGE_SIZE } from '../../../constants/pagination';
import { useTeamMembers } from '../../teamMembers/hooks/useTeamMembers';
import { ShiftScope } from '../types';

const SCOPE_OPTIONS = [
  { value: ShiftScope.Upcoming, label: 'Upcoming' },
  { value: ShiftScope.All, label: 'All' },
];

interface ShiftFiltersProps {
  scope: ShiftScope;
  memberId?: string;
  onScopeChange: (scope: ShiftScope) => void;
  onMemberChange: (memberId?: string) => void;
}

export function ShiftFilters({
  scope,
  memberId,
  onScopeChange,
  onMemberChange,
}: ShiftFiltersProps) {
  const { data, isError } = useTeamMembers({ page: 1, limit: MAX_PAGE_SIZE });
  const memberOptions = data?.data.map(({ id, name }) => ({ value: id, label: name })) ?? [];

  return (
    <Group gap="sm">
      <SegmentedControl
        aria-label="Scope"
        data={SCOPE_OPTIONS}
        value={scope}
        onChange={(value) => onScopeChange(value as ShiftScope)}
      />
      <Select
        aria-label="Team member"
        placeholder="All members"
        data={memberOptions}
        value={memberId ?? null}
        onChange={(value) => onMemberChange(value ?? undefined)}
        error={isError ? 'Could not load team members' : undefined}
        searchable
        clearable
        w={220}
      />
    </Group>
  );
}
