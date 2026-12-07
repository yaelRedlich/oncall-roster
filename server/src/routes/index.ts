import { Router } from 'express';
import { authRouter } from './auth.routes';
import { shiftRouter } from './shift.routes';
import { teamMemberRouter } from './teamMember.routes';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/shifts', shiftRouter);
apiRouter.use('/team-members', teamMemberRouter);
