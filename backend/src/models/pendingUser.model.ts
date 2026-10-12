import crypto from 'crypto';
import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface PendingUserRow extends RowDataPacket {
  email: string;
  full_name: string;
  phone: string | null;
  grade: number | null;
  password_hash: string;
  code: string;
  token?: string | null;
  expires_at: Date;
  attempts: number;
  last_sent_at: Date | null;
}

export interface UpsertPendingUserParams {
  email: string;
  fullName: string;
  passwordHash: string;
  phone?: string | null;
  grade?: number | null;
  code: string;
  token?: string | null;
  expiresAt: Date;
  lastSentAt?: Date;
}

export interface UpdateCodeParams {
  email: string;
  code: string;
  token?: string | null;
  expiresAt: Date;
  lastSentAt?: Date;
}

export async function findByEmail(email: string): Promise<PendingUserRow | null> {
  const [rows] = await pool.query<PendingUserRow[]>(
    'SELECT * FROM pending_users WHERE email = ? LIMIT 1',
    [email.trim().toLowerCase()]
  );
  return rows[0] || null;
}

export async function findByPhone(phone: string): Promise<PendingUserRow | null> {
  const [rows] = await pool.query<PendingUserRow[]>(
    'SELECT * FROM pending_users WHERE phone = ? LIMIT 1',
    [phone.trim()]
  );
  return rows[0] || null;
}

/**
 * Tạo mới bản ghi đăng ký tạm (Dùng khi đăng ký lần đầu hoặc khi bản ghi cũ đã hết hạn)
 */
export async function upsert({
  email,
  fullName,
  passwordHash,
  phone = null,
  grade = null,
  code,
  token = null,
  expiresAt,
  lastSentAt,
}: UpsertPendingUserParams): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = lastSentAt || new Date();
  await pool.query(
    `INSERT INTO pending_users (email, full_name, password_hash, phone, grade, code, token, expires_at, attempts, last_sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       password_hash = VALUES(password_hash),
       phone = VALUES(phone),
       grade = VALUES(grade),
       code = VALUES(code),
       token = VALUES(token),
       expires_at = VALUES(expires_at),
       attempts = 0,
       last_sent_at = VALUES(last_sent_at)`,
    [normalizedEmail, fullName, passwordHash, phone, grade, code, token, expiresAt, now]
  );
}

/**
 * Cập nhật riêng phần mã OTP và thời gian hết hạn (Dùng riêng cho Resend OTP Code)
 * Tránh đọc lại và ghi đè password_hash không cần thiết.
 */
export async function updateCode({
  email,
  code,
  token = null,
  expiresAt,
  lastSentAt,
}: UpdateCodeParams): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = lastSentAt || new Date();
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE pending_users
     SET code = ?, token = ?, expires_at = ?, attempts = 0, last_sent_at = ?
     WHERE email = ?`,
    [code, token, expiresAt, now, normalizedEmail]
  );
  return result.affectedRows > 0;
}

/**
 * Tăng số lần thử OTP lên 1 nguyên tử
 */
export async function incrementAttempts(email: string): Promise<number> {
  const normalizedEmail = email.trim().toLowerCase();
  await pool.query(
    'UPDATE pending_users SET attempts = attempts + 1 WHERE email = ?',
    [normalizedEmail]
  );
  const updated = await findByEmail(normalizedEmail);
  return updated ? updated.attempts : 0;
}

/**
 * Xóa bản ghi pending bằng email.
 * Trả về true nếu xóa thành công (có 1 dòng bị xóa), false nếu không có dòng nào (đã bị xóa trước đó).
 */
export async function deleteByEmail(email: string): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM pending_users WHERE email = ?',
    [email.trim().toLowerCase()]
  );
  return result.affectedRows > 0;
}

/**
 * Dọn dẹp các bản ghi pending đã hết hạn khỏi DB.
 * Giữ lại bản ghi nếu thời gian cooldown 60s chưa trôi qua để chống spam.
 */
export async function cleanExpired(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM pending_users WHERE expires_at < NOW() AND (last_sent_at IS NULL OR last_sent_at < DATE_SUB(NOW(), INTERVAL 1 MINUTE))'
  );
  return result.affectedRows;
}
