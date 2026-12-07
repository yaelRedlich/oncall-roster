/** Server API paths, relative to the /api prefix added by httpClient. */
export const ApiEndpoint = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  shifts: {
    collection: '/shifts',
    current: '/shifts/current',
    range: '/shifts/range',
    byId: (shiftId: string) => `/shifts/${encodeURIComponent(shiftId)}`,
  },
  teamMembers: {
    list: '/team-members',
  },
} as const;
