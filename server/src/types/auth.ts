import type { UserRole } from '../constants/roles';

/** The identity carried by the access token and attached to `req.user`. */
export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

/** The user as returned to the client. */
export interface UserDto {
  id: string;
  email: string;
  role: UserRole;
}
