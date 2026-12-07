import {
  Alert,
  Box,
  Button,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { AppLogo } from '../../../components/AppLogo';
import { RoutePath } from '../../../constants/routes';
import { getErrorMessage, showError } from '../../../lib/notifications';
import type { LoginCredentials } from '../types';
import { useAuth } from '../hooks/useAuth';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function LoginPage() {
  const { user, login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginCredentials>({
    mode: 'uncontrolled',
    initialValues: { email: '', password: '' },
    validate: {
      email: (value) => (EMAIL_PATTERN.test(value.trim()) ? null : 'Enter a valid email'),
      password: (value) => (value ? null : 'Enter your password'),
    },
  });

  if (user) return <Navigate to={RoutePath.board} replace />;

  async function handleSubmit(credentials: LoginCredentials) {
    setServerError(null);
    setIsSubmitting(true);
    try {
      // On success the user is stored in the auth context and this page redirects itself
      await login(credentials);
    } catch (error) {
      setServerError(getErrorMessage(error));
      showError(error, 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Group gap={0} align="stretch" mih="100vh" wrap="nowrap">
      <Box
        visibleFrom="md"
        bg="brand.9"
        c="white"
        p={56}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <AppLogo inverted />
        <Stack gap="md" maw={440}>
          <Title order={2} fz={40} lh={1.15}>
            Always know who&apos;s on call.
          </Title>
          <Text fz="lg" c="brand.1">
            Plan support shifts, see who is reachable right now, and keep the rotation fair — in one
            place.
          </Text>
        </Stack>
        <Text fz="sm" c="brand.2">
          Team support schedule
        </Text>
      </Box>

      <Box
        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        p="xl"
      >
        <Stack w="100%" maw={400} gap="xl">
          <Box hiddenFrom="md">
            <AppLogo />
          </Box>
          <Stack gap={6}>
            <Title order={1} fz={28}>
              Log in
            </Title>
            <Text c="dimmed">Use your team account to open the roster.</Text>
          </Stack>

          <form onSubmit={form.onSubmit((values) => void handleSubmit(values))} noValidate>
            <Stack gap="md">
              <TextInput
                label="Email"
                type="email"
                autoComplete="email"
                size="md"
                key={form.key('email')}
                {...form.getInputProps('email')}
              />
              <PasswordInput
                label="Password"
                autoComplete="current-password"
                size="md"
                key={form.key('password')}
                {...form.getInputProps('password')}
              />
              {serverError && (
                <Alert color="red" variant="light" role="alert">
                  {serverError}
                </Alert>
              )}
              <Button type="submit" size="md" loading={isSubmitting}>
                Log in
              </Button>
            </Stack>
          </form>

          <Text fz="sm" c="dimmed">
            Demo accounts are listed in the project README.
          </Text>
        </Stack>
      </Box>
    </Group>
  );
}
