import type { CookieOptions, Request, Response } from 'express';
import { ACCESS_TOKEN_TTL_SECONDS, AUTH_COOKIE_NAME } from '../config/auth';
import { isCookieSecure } from '../config/env';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isCookieSecure,
  sameSite: 'lax',
  path: '/',
};

export function setAuthCookie(res: Response, accessToken: string): void {
  res.cookie(AUTH_COOKIE_NAME, accessToken, {
    ...cookieOptions,
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
}

export function readAuthCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[AUTH_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
