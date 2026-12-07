import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { CURRENT_USER_QUERY_KEY } from '../../../api/queryClient';
import * as authApi from '../api';
import { AuthContext, type AuthContextValue } from '../context/AuthContext';
import { UserRole, type LoginCredentials } from '../types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isPending } = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: authApi.fetchCurrentUser,
    staleTime: Infinity,
    retry: false,
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === UserRole.Admin,
      isLoading: isPending,
      login: async (credentials: LoginCredentials) => {
        const loggedInUser = await authApi.login(credentials);
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, loggedInUser);
      },
      logout: async () => {
        await authApi.logout();
        // Drop every cached response of the previous user, then mark the session as ended
        queryClient.removeQueries({
          predicate: (query) => query.queryKey[0] !== CURRENT_USER_QUERY_KEY[0],
        });
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      },
    }),
    [user, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
