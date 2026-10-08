import { Request, Response, NextFunction } from 'express';
import env from '../config/env';
import ApiError from '../utils/ApiError';

export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  next(new ApiError(404, 'Resource not found'));
};

interface ErrorWithCode extends Error {
  statusCode?: number;
  code?: string;
  type?: string;
  errors?: Record<string, string> | null;
}

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err: ErrorWithCode, req: Request, res: Response, _next: NextFunction): void => {
  let status = err.statusCode || 500;
  let message = err.message || 'An error occurred';
  let errors: Record<string, string> | null = err.errors ?? null;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Payload JSON không hợp lệ';
    errors = null;
  } else if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'Dữ liệu đã tồn tại';
    errors = null;
  }

  if (status >= 500) {
    if (env.nodeEnv !== 'test') console.error(err);
    message = 'Internal server error';
    errors = null;
  }

  res.status(status).json({
    status,
    message,
    errors,
    timestamp: new Date().toISOString(),
  });
};
