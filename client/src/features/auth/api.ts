import { ApiEndpoint } from '../../api/endpoints';
import { ApiError, httpClient } from '../../api/httpClient';
import type { LoginCredentials, User } from './types';

export async function login(credentials: LoginCredentials): Promise<User> {
  const { user } = await httpClient<{ user: User }>(ApiEndpoint.auth.login, {
    method: 'POST',
    body: credentials,
  });
  return user;
}

export function logout(): Promise<void> {
  return httpClient<void>(ApiEndpoint.auth.logout, { method: 'POST' });
}

/** The logged-in user, or null when there is no valid session. */
export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const { user } = await httpClient<{ user: User }>(ApiEndpoint.auth.me);
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
