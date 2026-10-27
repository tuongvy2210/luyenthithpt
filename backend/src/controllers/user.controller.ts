import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import ApiError from '../utils/ApiError';
import * as userService from '../services/user.service';
import * as userModel from '../models/user.model';

// GET /api/users?page=1&limit=20&role=STUDENT&keyword=...&isActive=true (admin)
export const list = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const role = req.query.role as string | undefined;
  const keyword = req.query.keyword as string | undefined;
  const sortBy = req.query.sortBy as string | undefined;
  const sortOrder = req.query.sortOrder as ('ASC' | 'DESC' | 'asc' | 'desc') | undefined;
  let isActive: boolean | undefined = undefined;
  if (req.query.isActive !== undefined) {
    isActive = req.query.isActive === 'true' || req.query.isActive === '1';
  }

  const { rows, total } = await userModel.list({ page, limit, role, keyword, isActive, sortBy, sortOrder });
  success(res, {
    items: rows.map(userModel.toPublic),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// POST /api/users   (admin tạo tài khoản)
export const create = asyncHandler(async (req: Request, res: Response) => {
  const row = await userService.createAccount(req.body);
  success(res, { user: row ? userModel.toPublic(row) : null }, 'Account created successfully', 201);
});

// GET /api/users/:id (admin xem chi tiết 1 user)
export const getById = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getUserById(Number(req.params.id));
  success(res, { user: userModel.toPublic(user) });
});

// PUT /api/users/:id (admin cập nhật thông tin user)
export const adminUpdate = asyncHandler(async (req: Request, res: Response) => {
  const row = await userService.adminUpdateUser(Number(req.params.id), req.body);
  success(res, { user: row ? userModel.toPublic(row) : null }, 'Cập nhật người dùng thành công');
});

// PATCH /api/users/:id/status (admin khóa/kích hoạt user)
export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const targetId = Number(req.params.id);
  const currentAdminId = req.user!.id;
  const isActive = Boolean(req.body.isActive);
  await userService.setStatus(targetId, currentAdminId, isActive);
  success(res, { isActive }, 'Cập nhật trạng thái tài khoản thành công');
});

// DELETE /api/users/:id (admin xóa user)
export const remove = asyncHandler(async (req: Request, res: Response) => {
  const targetId = Number(req.params.id);
  const currentAdminId = req.user!.id;
  await userService.deleteUser(targetId, currentAdminId);
  success(res, null, 'Xoá người dùng thành công');
});

// GET /api/users/me (cần token)
export const me = asyncHandler(async (req: Request, res: Response) => {
  success(res, { user: req.user });
});

// PUT /api/users/me (cần token)
export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const { fullName, phone, birthDate, gender, grade, school, province, targetExam } = req.body;
  const row = await userService.updateProfile(req.user!.id, {
    fullName,
    phone,
    birthDate,
    gender,
    grade,
    school,
    province,
    targetExam,
  });
  success(res, { user: row ? userModel.toPublic(row) : null }, 'Profile updated successfully');
});

// PUT /api/users/me/password (cần token)
export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  await userService.changePassword(req.user!.id, { currentPassword, newPassword });
  success(res, null, 'Đổi mật khẩu thành công');
});

// POST /api/users/me/avatar (cần token)
export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Vui lòng chọn file ảnh để tải lên');
  }
  const row = await userService.updateAvatar(req.user!.id, req.file.filename);
  success(res, { user: row ? userModel.toPublic(row) : null }, 'Tải ảnh đại diện lên thành công');
});
