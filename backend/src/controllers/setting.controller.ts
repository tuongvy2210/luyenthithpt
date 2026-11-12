import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as settingService from '../services/setting.service';

/** GET /api/settings/public (Khách và học sinh đọc thông tin thương hiệu, banner, logo) */
export const getPublicSettings = asyncHandler(async (_req: Request, res: Response) => {
  const data = await settingService.getPublicSettings();
  success(res, data);
});

/** GET /api/admin/settings (Admin đọc toàn bộ cài đặt) */
export const getAdminSettings = asyncHandler(async (_req: Request, res: Response) => {
  const data = await settingService.getAllSettings();
  success(res, data);
});

/** PUT /api/admin/settings (Admin cập nhật cài đặt) */
export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const data = await settingService.updateSettings(req.body || {});
  success(res, data, 'Cập nhật cài đặt hệ thống thành công');
});

/** POST /api/admin/settings/clear-cache (Admin làm mới bộ nhớ đệm) */
export const clearCache = asyncHandler(async (_req: Request, res: Response) => {
  settingService.invalidateCache();
  success(res, null, 'Đã làm mới bộ nhớ đệm hệ thống thành công');
});

