import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface PasswordResetRow extends RowDataPacket {
  id: number;
  email: string;
  code: string;
  token: string;
  expires_at: Date;
  attempts: number;
  last_sent_at: Date | null;
  created_at: Date;
}

export interface UpsertPasswordResetParams {
  email: string;
  code: string;
  token: string;
  expiresAt: Date;
  lastSentAt?: Date;
}

export async function findByEmail(email: string): Promise<PasswordResetRow | null> {
  const [rows] = await pool.query<PasswordResetRow[]>(
    'SELECT * FROM password_resets WHERE email = ? LIMIT 1',
    [email.trim().toLowerCase()]
  );
  return rows[0] || null;
}

export async function findByToken(token: string): Promise<PasswordResetRow | null> {
  const [rows] = await pool.query<PasswordResetRow[]>(
    'SELECT * FROM password_resets WHERE token = ? LIMIT 1',
    [token]
  );
  return rows[0] || null;
}

export async function upsert({ email, code, token, expiresAt, lastSentAt }: UpsertPasswordResetParams): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = lastSentAt || new Date();
  await pool.query(
    `INSERT INTO password_resets (email, code, token, expires_at, attempts, last_sent_at)
     VALUES (?, ?, ?, ?, 0, ?)
     ON DUPLICATE KEY UPDATE
       code = VALUES(code),
       token = VALUES(token),
       expires_at = VALUES(expires_at),
       attempts = 0,
       last_sent_at = VALUES(last_sent_at)`,
    [normalizedEmail, code, token, expiresAt, now]
  );
}

export async function deleteByEmail(email: string): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM password_resets WHERE email = ?',
    [email.trim().toLowerCase()]
  );
  return result.affectedRows > 0;
}

export async function cleanExpired(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM password_resets WHERE expires_at < NOW() AND (last_sent_at IS NULL OR last_sent_at < DATE_SUB(NOW(), INTERVAL 1 MINUTE))'
  );
  return result.affectedRows;
}
