// Tạo database mới (nếu chưa có) + tạo bảng + tạo tài khoản admin mặc định.
// Chạy:  npm run db:init   (có thể chạy lại nhiều lần, không bị lỗi/ghi đè)
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import env from '../src/config/env';

async function main(): Promise<void> {
  const { host, port, user, password, database, ssl } = env.db;
  if (!/^[A-Za-z0-9_]+$/.test(database)) {
    throw new Error('DB_NAME chỉ được chứa chữ, số và dấu gạch dưới');
  }

  console.log(`→ Kết nối tới ${host}:${port} với user "${user}" ...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    charset: 'utf8mb4',
    multipleStatements: true,
    connectTimeout: 15000,
    ssl: ssl ? { rejectUnauthorized: false } : undefined,
  });
  console.log(`✔ Đã kết nối MySQL: ${host}:${port}`);

  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`✔ Database "${database}" sẵn sàng`);

    await conn.query(`USE \`${database}\``);
    const schema = fs.readFileSync(path.join(__dirname, '../sql/schema.sql'), 'utf8');
    await conn.query(schema);
    console.log('✔ Đã tạo/kiểm tra các bảng: users, revoked_tokens, refresh_tokens, pending_users, password_resets');

    // Migration cho bảng users (loại bỏ cột cũ, thêm các cột mới)
    const dropColumns = ['target_score', 'exam_date', 'study_hours_per_week'];
    for (const col of dropColumns) {
      try {
        await conn.query(`ALTER TABLE users DROP COLUMN ${col}`);
      } catch {
        // Bỏ qua nếu cột không tồn tại
      }
    }

    const addColumns: Array<{ name: string; type: string }> = [
      { name: 'phone', type: 'VARCHAR(15) NULL' },
      { name: 'avatar_url', type: 'VARCHAR(255) NULL' },
      { name: 'birth_date', type: 'DATE NULL' },
      { name: 'gender', type: "ENUM('MALE', 'FEMALE', 'OTHER') NULL" },
      { name: 'grade', type: 'TINYINT UNSIGNED NULL' },
      { name: 'school', type: 'VARCHAR(150) NULL' },
      { name: 'province', type: 'VARCHAR(100) NULL' },
      { name: 'target_exam', type: "ENUM('THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK') NULL" },
      { name: 'google_id', type: 'VARCHAR(128) NULL COMMENT "Google OAuth sub ID"' },
    ];

    for (const col of addColumns) {
      try {
        await conn.query(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type}`);
      } catch (err: any) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
      }
    }

    try {
      await conn.query("ALTER TABLE users MODIFY COLUMN role ENUM('STUDENT', 'ADMIN') NOT NULL DEFAULT 'STUDENT'");
    } catch {
      // Ignore if fail
    }

    // Migration cho bảng pending_users
    try {
      await conn.query('ALTER TABLE pending_users ADD COLUMN phone VARCHAR(15) NULL');
    } catch (err: any) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
      await conn.query('ALTER TABLE pending_users ADD COLUMN grade TINYINT UNSIGNED NULL');
    } catch (err: any) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
      await conn.query('ALTER TABLE pending_users ADD COLUMN attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT "So lan nhap sai OTP"');
    } catch (err: any) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
      await conn.query('ALTER TABLE pending_users ADD COLUMN last_sent_at DATETIME NULL COMMENT "Thoi gian gui OTP gan nhat"');
    } catch (err: any) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    try {
      await conn.query('ALTER TABLE pending_users MODIFY COLUMN code VARCHAR(64) NOT NULL COMMENT "Hash SHA-256 ma OTP"');
    } catch {
      // Ignore if fail
    }
    try {
      await conn.query('ALTER TABLE password_resets MODIFY COLUMN code VARCHAR(64) NOT NULL COMMENT "Hash SHA-256 ma OTP"');
    } catch {
      // Ignore if fail
    }
    try {
      await conn.query('ALTER TABLE pending_users MODIFY COLUMN token VARCHAR(100) NULL DEFAULT NULL');
    } catch {
      // Ignore if fail
    }
    try {
      await conn.query('ALTER TABLE password_resets MODIFY COLUMN token VARCHAR(100) NULL DEFAULT NULL');
    } catch {
      // Ignore if fail
    }

    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [env.admin.email]
    );
    if (rows.length) {
      console.log(`• Admin ${env.admin.email} đã tồn tại, bỏ qua`);
    } else {
      const hash = await bcrypt.hash(env.admin.password, env.bcryptRounds);
      await conn.query(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'ADMIN')",
        [env.admin.name, env.admin.email, hash]
      );
      console.log(`✔ Đã tạo admin: ${env.admin.email} / ${env.admin.password}  (hãy đổi mật khẩu sau)`);
    }

    const { seedExams } = await import('./seed-exams');
    await seedExams();
  } finally {
    await conn.end();
  }
}

main().catch((err: { code?: string; message: string }) => {
  console.error(`✖ Lỗi (${err.code || 'ERR'}): ${err.message}`);
  if (err.code === 'ER_DBACCESS_DENIED_ERROR' || err.code === 'ER_SPECIFIC_ACCESS_DENIED_ERROR') {
    console.error('  → User MySQL chưa có quyền CREATE DATABASE. Nhờ chủ server cấp quyền, hoặc tạo DB thủ công rồi chạy lại.');
  }
  if (['ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND'].includes(err.code || '')) {
    console.error('  → Không tới được MySQL server. Kiểm tra mạng, host/port và firewall (cổng 3306).');
  }
  process.exit(1);
});
