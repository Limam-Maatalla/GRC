import { NextFunction, Request, Response } from 'express';
import { FieldValidationError, ValidationError, validationResult } from 'express-validator';
import { HttpError } from './errorHandler';

export interface ValidationErrorItem {
  field: string;
  message: string;
}

function extractFieldName(err: ValidationError): string {
  if ('path' in err && typeof (err as FieldValidationError).path === 'string') {
    return (err as FieldValidationError).path;
  }
  if ('location' in err && typeof err.location === 'string') {
    return err.location;
  }
  return 'unknown';
}

export const validateRequest = (req: Request, _res: Response, next: NextFunction): void => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const formattedErrors: ValidationErrorItem[] = result.array().map((err) => ({
      field: extractFieldName(err),
      message: String(err.msg || 'Invalid value'),
    }));

    const firstMessage = formattedErrors[0]?.message || 'Validation failed';
    next(new HttpError(400, firstMessage, formattedErrors));
    return;
  }

  next();
};
