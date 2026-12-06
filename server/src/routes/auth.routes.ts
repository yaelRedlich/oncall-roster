import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { loginRateLimiter } from '../middleware/rateLimiters';
import { requireAuth } from '../middleware/requireAuth';

export const authRouter = Router();

authRouter.post('/login', loginRateLimiter, authController.login);
authRouter.post('/logout', authController.logout);
authRouter.get('/me', requireAuth, authController.getCurrentUser);
