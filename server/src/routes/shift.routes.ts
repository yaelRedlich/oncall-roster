import { Router } from 'express';
import { UserRole } from '../constants/roles';
import * as shiftController from '../controllers/shift.controller';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';

export const shiftRouter = Router();

const requireAdmin = requireRole(UserRole.Admin);

shiftRouter.use(requireAuth);

shiftRouter.get('/', shiftController.listShifts);
shiftRouter.get('/current', shiftController.getCurrentShifts);
shiftRouter.get('/range', shiftController.getShiftsInRange);
shiftRouter.post('/', requireAdmin, shiftController.createShift);
shiftRouter.patch('/:id', requireAdmin, shiftController.updateShift);
shiftRouter.delete('/:id', requireAdmin, shiftController.deleteShift);
