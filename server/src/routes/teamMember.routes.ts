import { Router } from 'express';
import * as teamMemberController from '../controllers/teamMember.controller';
import { requireAuth } from '../middleware/requireAuth';

export const teamMemberRouter = Router();

teamMemberRouter.use(requireAuth);

teamMemberRouter.get('/', teamMemberController.listTeamMembers);
