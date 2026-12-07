import { Box, Container } from '@mantine/core';
import { AppHeader } from '../components/AppHeader';
import { OnCallNow } from '../features/shifts/components/OnCallNow';

export function BoardPage() {
  return (
    <Box bg="gray.0" mih="100vh">
      <AppHeader />
      <Container size="lg" py="xl">
        <OnCallNow />
      </Container>
    </Box>
  );
}
