import type { Request, Response } from 'express';
import { paginationQuerySchema } from '../schemas/common.schemas';
import * as teamMemberService from '../services/teamMember.service';

export async function listTeamMembers(req: Request, res: Response): Promise<void> {
  const pagination = paginationQuerySchema.parse(req.query);
  res.json(await teamMemberService.listTeamMembers(pagination));
}
