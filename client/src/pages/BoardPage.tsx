import { Box, Container, Paper, Stack, Tabs } from '@mantine/core';
import { AppHeader } from '../components/AppHeader';
import { OnCallNow } from '../features/shifts/components/OnCallNow';
import { ShiftsTab } from '../features/shifts/components/ShiftsTab';
import { TeamMembersTab } from '../features/teamMembers/components/TeamMembersTab';
import { BoardTab, useBoardSearchParams } from './useBoardSearchParams';

export function BoardPage() {
  const board = useBoardSearchParams();

  return (
    <Box bg="gray.0" mih="100vh">
      <AppHeader />
      <Container size="lg" py="xl">
        <Stack gap="xl">
          <OnCallNow />
          <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
            <Tabs
              value={board.tab}
              onChange={(value) => board.setTab(value as BoardTab)}
              keepMounted={false}
            >
              <Tabs.List px="lg">
                <Tabs.Tab value={BoardTab.Shifts} py="md" fw={600}>
                  Shifts
                </Tabs.Tab>
                <Tabs.Tab value={BoardTab.TeamMembers} py="md" fw={600}>
                  Team members
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value={BoardTab.Shifts}>
                <ShiftsTab
                  scope={board.scope}
                  memberId={board.memberId}
                  page={board.page}
                  onScopeChange={board.setScope}
                  onMemberChange={board.setMemberId}
                  onPageChange={board.setPage}
                />
              </Tabs.Panel>
              <Tabs.Panel value={BoardTab.TeamMembers}>
                <TeamMembersTab
                  page={board.teamPage}
                  onPageChange={board.setTeamPage}
                  onSeeAllShifts={board.showMemberShifts}
                />
              </Tabs.Panel>
            </Tabs>
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
