import { Container, Text, Title } from '@mantine/core';
import { AppHeader } from '../components/AppHeader';

export function BoardPage() {
  return (
    <>
      <AppHeader />
      <Container size="lg" py="xl">
        <Title order={1} fz={24}>
          On call now
        </Title>
        <Text c="dimmed" mt="xs">
          The board is built in the next step.
        </Text>
      </Container>
    </>
  );
}
