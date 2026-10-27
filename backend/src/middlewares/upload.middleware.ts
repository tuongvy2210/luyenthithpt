import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer, { FileFilterCallback } from 'multer';
import { Request, Response, NextFunction } from 'express';
import ApiError from '../utils/ApiError';

export const AVATAR_UPLOAD_DIR = path.resolve(__dirname, '../../public/uploads/avatars');

// Đảm bảo thư mục upload tồn tại
if (!fs.existsSync(AVATAR_UPLOAD_DIR)) {
  fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
}

// Danh sách MIME type và đuôi file được phép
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
    // Tạo UUID để tránh xung đột và tấn công path traversal
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
    const randomName = `${crypto.randomUUID()}${ext}`;
    cb(null, randomName);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  // Kiểm tra MIME type
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(new ApiError(400, 'Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP)'));
  }

  // Kiểm tra đuôi file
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
    fileSize: 2 * 1024 * 1024, // Tối đa 2MB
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

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1,
  },
}).single('file');

export const handleOptionalExcelUpload = (req: Request, res: Response, next: NextFunction): void => {
  excelUpload(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(413, 'File Excel tối đa 10MB'));
      }
      return next(new ApiError(400, `Lỗi tải file: ${err.message}`));
    }
    next();
  });
};

export const QUESTION_UPLOAD_DIR = path.resolve(__dirname, '../../public/uploads/questions');
if (!fs.existsSync(QUESTION_UPLOAD_DIR)) {
  fs.mkdirSync(QUESTION_UPLOAD_DIR, { recursive: true });
}

const QUESTION_ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/gif': '.gif',
};

const questionStorage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb) => {
    cb(null, QUESTION_UPLOAD_DIR);
  },
  filename: (_req: Request, file: Express.Multer.File, cb) => {
    const ext = QUESTION_ALLOWED_MIME_TYPES[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
    const randomName = `q_${crypto.randomUUID()}${ext}`;
    cb(null, randomName);
  },
});

const questionFileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (!QUESTION_ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(new ApiError(400, 'Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP, SVG, GIF)'));
  }
  const ext = path.extname(file.originalname).toLowerCase();
  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'];
  if (!validExtensions.includes(ext)) {
    return cb(new ApiError(400, 'Định dạng file không hợp lệ'));
  }
  cb(null, true);
};

const questionUpload = multer({
  storage: questionStorage,
  fileFilter: questionFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Tối đa 5MB
    files: 1,
  },
}).single('file');

export const handleQuestionImageUpload = (req: Request, res: Response, next: NextFunction): void => {
  questionUpload(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(413, 'Ảnh câu hỏi tối đa 5MB'));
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

