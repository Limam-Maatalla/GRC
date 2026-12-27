import { Request, Response, NextFunction } from 'express';

interface MongooseLikeError extends Error {
  code?: number;
  name: string;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message?: string }>;
  status?: number;
  type?: string;
}

export class HttpError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, HttpError.prototype);
  }
}

export const asyncHandler =
  <TReq extends Request = Request>(
    fn: (req: TReq, res: Response, next: NextFunction) => Promise<void>
  ) =>
  (req: Request, res: Response, next: NextFunction): void => {
    void fn(req as TReq, res, next).catch(next);
  };

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const isProd = process.env.NODE_ENV === 'production';

  if (err instanceof HttpError) {
    const payload: Record<string, unknown> = { message: err.message };
    if (err.details !== undefined && !isProd) {
      payload.details = err.details;
    }
    res.status(err.statusCode).json(payload);
    return;
  }

  const mongoErr = err as MongooseLikeError | undefined;

  if (mongoErr?.name === 'CastError') {
    res.status(400).json({ message: 'Invalid resource identifier format' });
    return;
  }

  if (mongoErr?.code === 11000) {
    res.status(409).json({ message: 'Duplicate record already exists' });
    return;
  }

  if (mongoErr?.name === 'ValidationError') {
    const messages = mongoErr.errors
      ? Object.values(mongoErr.errors)
          .map((e) => e.message)
          .filter(Boolean)
      : [];
    res.status(400).json({
      message: messages[0] || 'Validation failed',
      ...(messages.length > 0 && !isProd ? { details: messages } : {}),
    });
    return;
  }

  if (mongoErr?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Invalid JSON request body' });
    return;
  }

  const fallbackMessage =
    !isProd && err instanceof Error ? err.message : 'Internal server error';

  if (!isProd && err instanceof Error) {
    console.error('[ErrorHandler]', err);
  } else if (err instanceof Error) {
    console.error('[ErrorHandler]', err.name);
  }

  res.status(500).json({ message: fallbackMessage });
};
