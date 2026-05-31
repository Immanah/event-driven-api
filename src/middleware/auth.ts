import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler';

declare global {
  namespace Express {
    interface Request {
      actorId?: string;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new AppError('Missing or malformed Authorization header', 401);
  }

  const token = header.slice(7);
  try {
    const secret = process.env.JWT_SECRET ?? 'fallback_dev_secret';
    const decoded = jwt.verify(token, secret) as { sub: string };
    req.actorId = decoded.sub;
    next();
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }
}
