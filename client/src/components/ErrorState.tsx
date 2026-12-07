import { Alert, Button, Group, Text } from '@mantine/core';
import { getErrorMessage } from '../lib/notifications';

interface ErrorStateProps {
  error: unknown;
  onRetry: () => void;
  title?: string;
}

export function ErrorState({ error, onRetry, title = 'Could not load data' }: ErrorStateProps) {
  return (
    <Alert color="red" variant="light" title={title}>
      <Group justify="space-between" gap="sm">
        <Text fz="sm">{getErrorMessage(error)}</Text>
        <Button size="xs" variant="white" color="red" onClick={onRetry}>
          Try again
        </Button>
      </Group>
    </Alert>
  );
}
