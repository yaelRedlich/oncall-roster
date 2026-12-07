import { Text } from '@mantine/core';

export function EmptyState({ message }: { message: string }) {
  return (
    <Text c="dimmed" ta="center" fz="sm" py="xl">
      {message}
    </Text>
  );
}
