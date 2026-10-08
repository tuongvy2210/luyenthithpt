import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError';

const validate = (req: Request, res: Response, next: NextFunction): void => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errorsObj: Record<string, string> = {};
  result.array().forEach((e) => {
    const field = (e as { path: string }).path;
    if (field && !errorsObj[field]) {
      errorsObj[field] = e.msg;
    }
  });

  next(new ApiError(400, 'Dữ liệu không hợp lệ', errorsObj));
};

export default validate;
