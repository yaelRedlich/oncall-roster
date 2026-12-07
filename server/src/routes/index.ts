import { Router } from 'express';
import { authRouter } from './auth.routes';
import { shiftRouter } from './shift.routes';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/shifts', shiftRouter);
