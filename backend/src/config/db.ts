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
  timezone: 'Z', // MySQL lưu giờ UTC: đọc/ghi theo UTC để không lệch 7 tiếng khi app chạy ở máy giờ Việt Nam
  ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
});

export async function testConnection(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}
