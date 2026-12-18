import type { NextFunction, Request, Response } from 'express';

import { verifyAccessToken } from '../modules/auth/token.js';
import { ApiError } from '../utils/ApiError.js';

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const authorization = req.get('authorization');
  const [scheme, token] = authorization?.split(' ') ?? [];

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    next(new ApiError(401, 'Authentication required.'));
    return;
  }

  try {
    const claims = verifyAccessToken(token);
    const createdAt = new Date(claims.createdAt);
    const updatedAt = new Date(claims.updatedAt);

    if (Number.isNaN(createdAt.getTime()) || Number.isNaN(updatedAt.getTime())) {
      throw new ApiError(401, 'Invalid or expired access token.');
    }

    req.user = {
      id: claims.sub,
      name: claims.name,
      email: claims.email,
      emailVerified: claims.emailVerified,
      createdAt,
      updatedAt,
    };

    next();
  } catch (error) {
    next(error);
  }
};
