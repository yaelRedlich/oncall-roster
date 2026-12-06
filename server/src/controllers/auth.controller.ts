import type { Request, Response } from 'express';
import { getAuthenticatedUser } from '../middleware/requireAuth';
import { loginSchema } from '../schemas/auth.schemas';
import * as authService from '../services/auth.service';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie';

export async function login(req: Request, res: Response): Promise<void> {
  const credentials = loginSchema.parse(req.body);
  const { user, accessToken } = await authService.login(credentials);

  setAuthCookie(res, accessToken);
  res.json({ user });
}

export function logout(_req: Request, res: Response): void {
  clearAuthCookie(res);
  res.status(204).end();
}

export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  const { id } = getAuthenticatedUser(req);
  const user = await authService.getUserById(id);
  res.json({ user });
}
