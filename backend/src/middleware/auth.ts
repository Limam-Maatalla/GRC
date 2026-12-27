import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import StaffMember, { IStaffMember, StaffRole } from '../models/StaffMember';
import { HttpError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  staffMember?: IStaffMember;
  user?: IStaffMember;
}

interface JwtPayload {
  id?: string;
}

export const protect = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new HttpError(401, 'Not authorized, token missing'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new HttpError(401, 'Not authorized, token missing'));
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    next(new HttpError(500, 'JWT secret is not configured'));
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    if (!decoded?.id || !mongoose.isValidObjectId(decoded.id)) {
      next(new HttpError(401, 'Not authorized, invalid token payload'));
      return;
    }

    const foundMember = await StaffMember.findById(decoded.id).select('-password');
    if (!foundMember) {
      next(new HttpError(401, 'Staff member belonging to this token no longer exists'));
      return;
    }

    if (!foundMember.isEmailVerified) {
      next(new HttpError(403, 'Email is not verified yet'));
      return;
    }

    req.staffMember = foundMember;
    req.user = foundMember;
    next();
  } catch {
    next(new HttpError(401, 'Not authorized, invalid or expired token'));
  }
};

export const authorize = (...roles: StaffRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const currentMember = req.staffMember ?? req.user;
    if (!currentMember || !roles.includes(currentMember.role)) {
      next(
        new HttpError(
          403,
          `Forbidden: role '${currentMember?.role || 'unknown'}' does not have permission for this action`
        )
      );
      return;
    }
    next();
  };
};
