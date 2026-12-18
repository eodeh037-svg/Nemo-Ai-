import type { Request, Response } from 'express';

import { asyncHandler } from '../../utils/asyncHandler.js';
import { getMe, login, logout, register, rotateSession } from './auth.service.js';
import {
  parseLoginInput,
  parseRefreshInput,
  parseRegisterInput,
} from './validation.js';

export const registerHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = parseRegisterInput(req.body);
  const session = await register(input);

  res.status(201).json({
    success: true,
    message: 'Account created.',
    data: session,
  });
});

export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = parseLoginInput(req.body);
  const session = await login(input);

  res.status(200).json({
    success: true,
    message: 'Signed in.',
    data: session,
  });
});

export const refreshHandler = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = parseRefreshInput(req.body);
  const session = await rotateSession(refreshToken);

  res.status(200).json({
    success: true,
    message: 'Session refreshed.',
    data: session,
  });
});

export const logoutHandler = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = parseRefreshInput(req.body);
  await logout(refreshToken);

  res.status(200).json({
    success: true,
    message: 'Signed out.',
  });
});

export const meHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  const user = await getMe(req.user.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
});
