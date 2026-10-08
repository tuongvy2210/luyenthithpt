import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import env from '../config/env';
import ApiError from '../utils/ApiError';
import { pool } from '../config/db';
import * as userModel from '../models/user.model';
import { AVATAR_UPLOAD_DIR } from '../middlewares/upload.middleware';

interface CreateAccountParams {
  fullName: string;
  email: string;
  password: string;
  role?: string;
}

export async function createAccount({ fullName, email, password, role = 'student' }: CreateAccountParams) {
  const normalizedEmail = email.trim().toLowerCase();
  if (await userModel.findByEmail(normalizedEmail)) {
    throw new ApiError(409, 'Email này đã được sử dụng');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  try {
    const id = await userModel.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
    });
    return userModel.findById(id);
  } catch (err) {
    const error = err as { code?: string };
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'Email này đã được sử dụng');
    throw err;
  }
}

export async function updateProfile(userId: number, data: userModel.UpdateProfileData) {
  const sanitized: userModel.UpdateProfileData = {};

  if (data.fullName !== undefined) sanitized.fullName = data.fullName.trim();

  if (data.phone !== undefined) {
    const rawPhone = typeof data.phone === 'string' ? data.phone.trim() : null;
    sanitized.phone = rawPhone === '' ? null : rawPhone;
    if (sanitized.phone) {
      const existingPhoneUser = await userModel.findByPhone(sanitized.phone);
      if (existingPhoneUser && existingPhoneUser.id !== userId) {
        throw new ApiError(409, 'Số điện thoại đã được sử dụng');
      }
    }
  }

  if (data.birthDate !== undefined) {
    const rawBirthDate = typeof data.birthDate === 'string' ? data.birthDate.trim() : null;
    sanitized.birthDate = rawBirthDate === '' ? null : rawBirthDate;
    if (sanitized.birthDate) {
      const bDate = new Date(sanitized.birthDate);
      if (isNaN(bDate.getTime()) || bDate >= new Date()) {
        throw new ApiError(400, 'Ngày sinh không hợp lệ hoặc phải là ngày trong quá khứ', { birthDate: 'Ngày sinh phải là ngày trong quá khứ' });
      }
    }
  }

  if (data.gender !== undefined) {
    const rawGender = (data.gender as unknown as string) ?? '';
    sanitized.gender = rawGender === '' ? null : (data.gender as userModel.UpdateProfileData['gender']);
  }

  if (data.grade !== undefined) {
    const rawGrade = (data.grade as unknown as string) ?? '';
    sanitized.grade = (rawGrade === '' || data.grade === null) ? null : Number(data.grade);
  }

  if (data.school !== undefined) {
    const rawSchool = typeof data.school === 'string' ? data.school.trim() : null;
    sanitized.school = rawSchool === '' ? null : rawSchool;
  }

  if (data.province !== undefined) {
    const rawProvince = typeof data.province === 'string' ? data.province.trim() : null;
    sanitized.province = rawProvince === '' ? null : rawProvince;
  }

  if (data.targetExam !== undefined) {
    const rawTargetExam = (data.targetExam as unknown as string) ?? '';
    sanitized.targetExam = rawTargetExam === '' ? null : (data.targetExam as userModel.UpdateProfileData['targetExam']);
  }

  if (data.avatarUrl !== undefined) {
    sanitized.avatarUrl = data.avatarUrl;
  }

  try {
    await userModel.updateProfile(userId, sanitized);
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'Số điện thoại đã được sử dụng');
    }
    throw err;
  }

  return userModel.findById(userId);
}

export interface ChangePasswordParams {
  currentPassword?: string;
  newPassword?: string;
}

export async function changePassword(userId: number, { currentPassword, newPassword }: ChangePasswordParams): Promise<void> {
  if (!currentPassword) {
    throw new ApiError(400, 'Mật khẩu hiện tại không được để trống');
  }
  if (!newPassword || newPassword.length < 6 || newPassword.length > 64) {
    throw new ApiError(400, 'Mật khẩu mới phải từ 6 đến 64 ký tự');
  }

  const user = await userModel.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Tài khoản không tồn tại');
  }

  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) {
    throw new ApiError(400, 'Mật khẩu hiện tại không chính xác');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');
  }

  const newHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);
}

export async function updateAvatar(userId: number, filename: string) {
  const user = await userModel.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Tài khoản không tồn tại');
  }

  // Clear old avatar file if present
  if (user.avatar_url) {
    const oldFilename = path.basename(user.avatar_url);
    const oldPath = path.join(AVATAR_UPLOAD_DIR, oldFilename);
    try {
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    } catch (err) {
      console.error(`[Avatar Service Error] Failed to delete old avatar ${oldPath}:`, (err as Error).message);
    }
  }

  const avatarUrl = `/uploads/avatars/${filename}`;
  await userModel.updateProfile(userId, { avatarUrl });
  return userModel.findById(userId);
}
