import type { Request, Response } from 'express';

import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  completeFinancialProfile,
  getFinancialProfile,
  saveFinancialProfile,
} from './financialProfile.service.js';
import {
  parseCompleteFinancialProfile,
  parseUpdateFinancialProfile,
} from './validation.js';

type AuthenticatedRequest = Request & { user?: { id?: string } };

const authenticatedUserId = (req: Request): string => {
  const userId = (req as AuthenticatedRequest).user?.id;
  if (!userId) throw new ApiError(401, 'Authentication required.');
  return userId;
};

export const getFinancialProfileHandler = asyncHandler(async (req: Request, res: Response) => {
  const profile = await getFinancialProfile(authenticatedUserId(req));
  res.status(200).json({ success: true, data: { profile } });
});

export const updateFinancialProfileHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = parseUpdateFinancialProfile(req.body);
  const profile = await saveFinancialProfile(authenticatedUserId(req), input);
  res.status(200).json({
    success: true,
    message: 'Financial profile saved.',
    data: { profile },
  });
});

export const completeFinancialProfileHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = parseCompleteFinancialProfile(req.body);
  const profile = await completeFinancialProfile(authenticatedUserId(req), input);
  res.status(200).json({
    success: true,
    message: 'Financial onboarding completed.',
    data: { profile },
  });
});
