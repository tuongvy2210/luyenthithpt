import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface RefreshTokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

export interface CreateRefreshTokenParams {
  userId: number;
  tokenHash: string;
  expiresAt: Date;
}

export async function create({ userId, tokenHash, expiresAt }: CreateRefreshTokenParams): Promise<void> {
  await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, tokenHash, expiresAt]
  );
}

export async function findByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
  const [rows] = await pool.query<RefreshTokenRow[]>(
    'SELECT * FROM refresh_tokens WHERE token_hash = ? LIMIT 1',
    [tokenHash]
  );
  return rows[0] || null;
}

export async function revokeByHash(tokenHash: string, userId?: number): Promise<boolean> {
  let query = 'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL';
  const params: unknown[] = [tokenHash];
  if (userId !== undefined && userId !== null) {
    query += ' AND user_id = ?';
    params.push(userId);
  }
  const [result] = await pool.query<ResultSetHeader>(query, params);
  return result.affectedRows > 0;
}

export async function revokeAllByUser(userId: number): Promise<void> {
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
    [userId]
  );
}

/**
 * Dọn dẹp các refresh token đã hết hạn khỏi DB.
 * Xóa các bản ghi có expires_at < NOW() (bao gồm cả token đã thu hồi quá thời hạn sống).
 */
export async function cleanExpired(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM refresh_tokens WHERE expires_at < NOW()'
  );
  return result.affectedRows;
}

