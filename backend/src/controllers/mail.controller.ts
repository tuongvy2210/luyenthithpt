import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as mailService from '../services/mail.service';

// POST /api/mail/test
export const testSendMail = asyncHandler(async (req: Request, res: Response) => {
  const result = await mailService.sendMail(req.body);
  success(res, result, 'Test email sent successfully');
});
