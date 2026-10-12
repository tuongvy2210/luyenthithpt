import mysql from 'mysql2/promise';
import env from './env';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 15000,
  dateStrings: ['DATE'], //'YYYY-MM-DD'
  ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
});

export async function testConnection(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    // Đảm bảo cột code có đủ độ dài (VARCHAR(64)) để lưu hash SHA-256 của mã OTP
    try {
      await conn.query('ALTER TABLE pending_users MODIFY COLUMN code VARCHAR(64) NOT NULL');
      await conn.query('ALTER TABLE password_resets MODIFY COLUMN code VARCHAR(64) NOT NULL');
      await conn.query('ALTER TABLE pending_users MODIFY COLUMN token VARCHAR(100) NULL DEFAULT NULL');
      await conn.query('ALTER TABLE password_resets MODIFY COLUMN token VARCHAR(100) NULL DEFAULT NULL');
    } catch {
      // Bỏ qua nếu bảng chưa tồn tại hoặc không đủ quyền ALTER
    }
  } finally {
    conn.release();
  }
}
