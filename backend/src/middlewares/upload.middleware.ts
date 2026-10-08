import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer, { FileFilterCallback } from 'multer';
import { Request, Response, NextFunction } from 'express';
import ApiError from '../utils/ApiError';

export const AVATAR_UPLOAD_DIR = path.resolve(__dirname, '../../public/uploads/avatars');

// Ensure upload directory exists
if (!fs.existsSync(AVATAR_UPLOAD_DIR)) {
  fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
}

// OWASP Whitelist for image MIME types and extensions
const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb) => {
    cb(null, AVATAR_UPLOAD_DIR);
  },
  filename: (_req: Request, file: Express.Multer.File, cb) => {
    // Generate UUID to avoid collisions and path traversal attacks
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
    const randomName = `${crypto.randomUUID()}${ext}`;
    cb(null, randomName);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  // 1. Strict MIME type check
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(new ApiError(400, 'Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP)'));
  }

  // 2. Extension check to prevent null byte & double extension injection
  const ext = path.extname(file.originalname).toLowerCase();
  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  if (!validExtensions.includes(ext)) {
    return cb(new ApiError(400, 'Định dạng file không hợp lệ'));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // Tối đa 2MB theo API CONTRACT
    files: 1,
  },
}).single('file');

export const handleAvatarUpload = (req: Request, res: Response, next: NextFunction): void => {
  upload(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(413, 'Ảnh tối đa 2MB'));
        }
        return next(new ApiError(400, `Lỗi tải file: ${err.message}`));
      }
      return next(err);
    }

    if (!req.file) {
      return next(new ApiError(400, 'Vui lòng chọn file ảnh để tải lên'));
    }

    next();
  });
};
