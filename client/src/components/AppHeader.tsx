import { Badge, Box, Button, Container, Group, Text } from '@mantine/core';
import { useState } from 'react';
import { useAuth } from '../features/auth/hooks/useAuth';
import { showError } from '../lib/notifications';
import { AppLogo } from './AppLogo';

export function AppHeader() {
  const { user, isAdmin, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      showError(error, 'Logout failed');
      setIsLoggingOut(false);
    }
  }

  return (
    <Box
      component="header"
      bg="white"
      style={{ borderBottom: '1px solid var(--mantine-color-gray-3)' }}
    >
      <Container size="lg" py="sm">
        <Group justify="space-between" wrap="wrap">
          <AppLogo />
          <Group gap="sm">
            <Text fz="sm" c="dimmed">
              {user?.email}
            </Text>
            <Badge variant="light" color={isAdmin ? 'brand' : 'gray'}>
              {isAdmin ? 'Admin' : 'Viewer'}
            </Badge>
            <Button variant="default" size="sm" onClick={handleLogout} loading={isLoggingOut}>
              Log out
            </Button>
          </Group>
        </Group>
      </Container>
    </Box>
  );
}
