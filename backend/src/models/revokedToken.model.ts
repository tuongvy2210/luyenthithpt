import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface RevokedTokenRow extends RowDataPacket {
  jti: string;
  expires_at: Date;
  created_at: Date;
}

export async function isRevoked(jti: string): Promise<boolean> {
  if (!jti) return false;
  const [rows] = await pool.query<RevokedTokenRow[]>(
    'SELECT jti FROM revoked_tokens WHERE jti = ? LIMIT 1',
    [jti]
  );
  return rows.length > 0;
}

export async function revoke(jti: string, expiresAt: Date): Promise<void> {
  await pool.query(
    'INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)',
    [jti, expiresAt]
  );
}

export async function cleanExpired(): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM revoked_tokens WHERE expires_at < NOW()'
  );
  return result.affectedRows;
}
