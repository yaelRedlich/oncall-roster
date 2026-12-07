import type { Request, Response } from 'express';
import { getAuthenticatedUser } from '../middleware/requireAuth';
import { idParamSchema } from '../schemas/common.schemas';
import {
  createShiftSchema,
  listShiftsQuerySchema,
  shiftRangeQuerySchema,
  updateShiftSchema,
} from '../schemas/shift.schemas';
import * as shiftService from '../services/shift.service';

export async function listShifts(req: Request, res: Response): Promise<void> {
  const query = listShiftsQuerySchema.parse(req.query);
  res.json(await shiftService.listShifts(query));
}

export async function getCurrentShifts(_req: Request, res: Response): Promise<void> {
  res.json({ data: await shiftService.getCurrentShifts() });
}

export async function getShiftsInRange(req: Request, res: Response): Promise<void> {
  const query = shiftRangeQuerySchema.parse(req.query);
  res.json({ data: await shiftService.getShiftsInRange(query) });
}

export async function createShift(req: Request, res: Response): Promise<void> {
  const input = createShiftSchema.parse(req.body);
  const { id: userId } = getAuthenticatedUser(req);
  res.status(201).json({ data: await shiftService.createShift(input, userId) });
}

export async function updateShift(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  const changes = updateShiftSchema.parse(req.body);
  res.json({ data: await shiftService.updateShift(id, changes) });
}

export async function deleteShift(req: Request, res: Response): Promise<void> {
  const { id } = idParamSchema.parse(req.params);
  await shiftService.deleteShift(id);
  res.status(204).end();
}
