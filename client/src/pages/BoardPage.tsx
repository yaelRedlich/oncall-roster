import { Box, Container, Paper, Stack } from '@mantine/core';
import { AppHeader } from '../components/AppHeader';
import { OnCallNow } from '../features/shifts/components/OnCallNow';
import { ShiftsTab } from '../features/shifts/components/ShiftsTab';

export function BoardPage() {
  return (
    <Box bg="gray.0" mih="100vh">
      <AppHeader />
      <Container size="lg" py="xl">
        <Stack gap="xl">
          <OnCallNow />
          <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
            <ShiftsTab />
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
