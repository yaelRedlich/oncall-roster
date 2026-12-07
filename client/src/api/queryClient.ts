import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './httpClient';

export const CURRENT_USER_QUERY_KEY = ['me'] as const;

/** Any request rejected with 401 means the session has ended: clear the user, RequireAuth redirects. */
function handleUnauthorized(error: unknown): void {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
  }
}

function isClientError(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => !isClientError(error) && failureCount < 1,
    },
  },
});
