// Tạo database mới (nếu chưa có) + tạo bảng + tạo tài khoản admin mặc định.
// Chạy:  npm run db:init   (có thể chạy lại nhiều lần, không bị lỗi/ghi đè)
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import env from '../src/config/env';
import { pool } from '../src/config/db';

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

    // Migration: them bang topics va cot topic_id/difficulty vao questions (idempotent)
    console.log('→ Kiểm tra/thêm bảng topics và cột topic_id, difficulty vào questions...');
    try {
      await conn.query(`
        CREATE TABLE IF NOT EXISTS topics (
          id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
          subject_code VARCHAR(20)  NOT NULL,
          name         VARCHAR(150) NOT NULL,
          created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_topics_subject_name (subject_code, name),
          KEY        idx_topics_subject     (subject_code),
          CONSTRAINT fk_topics_subject FOREIGN KEY (subject_code)
            REFERENCES subjects (code) ON UPDATE CASCADE ON DELETE RESTRICT
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    } catch (err: any) { if (err.code !== 'ER_TABLE_EXISTS_ERROR') throw err; }

    try {
      await conn.query(`ALTER TABLE questions ADD COLUMN image_url VARCHAR(500) NULL AFTER content`);
    } catch (err: any) { if (err.code !== 'ER_DUP_FIELDNAME') throw err; }

    try {
      await conn.query(`ALTER TABLE questions ADD COLUMN topic_id INT UNSIGNED NULL AFTER points`);
    } catch (err: any) { if (err.code !== 'ER_DUP_FIELDNAME') throw err; }

    try {
      await conn.query(`ALTER TABLE questions ADD COLUMN difficulty ENUM('EASY','MEDIUM','HARD') NULL AFTER topic_id`);
    } catch (err: any) { if (err.code !== 'ER_DUP_FIELDNAME') throw err; }

    try {
      await conn.query(`ALTER TABLE questions ADD KEY idx_questions_topic (topic_id)`);
    } catch (err: any) { if (err.code !== 'ER_DUP_KEYNAME') throw err; }

    try {
      await conn.query(`ALTER TABLE questions ADD KEY idx_questions_difficulty (difficulty)`);
    } catch (err: any) { if (err.code !== 'ER_DUP_KEYNAME') throw err; }

    try {
      await conn.query(
        `ALTER TABLE questions ADD CONSTRAINT fk_questions_topic FOREIGN KEY (topic_id) REFERENCES topics (id) ON DELETE SET NULL`
      );
    } catch (err: any) { if (err.code !== 'ER_DUP_KEY' && err.code !== 'ER_FK_DUP_NAME') throw err; }

    console.log('✔ Bảng topics và cột topic_id/difficulty sẵn sàng');

    // Seed chu de mac dinh neu chua co
    const [topicCountRows] = await conn.query<mysql.RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM topics');
    const existingTopicsCount = Number(topicCountRows[0]?.cnt ?? 0);
    if (existingTopicsCount === 0) {
      console.log('→ Khởi tạo các chủ đề mặc định theo chương trình GDPT 2018...');
      const defaultTopics: Record<string, string[]> = {
        TOAN: [
          'Mệnh đề - Tập hợp', 'Bất phương trình, hệ bất phương trình bậc nhất hai ẩn',
          'Hàm số bậc hai và đồ thị', 'Hệ thức lượng trong tam giác', 'Vectơ',
          'Phương pháp toạ độ trong mặt phẳng', 'Hàm số lượng giác và phương trình lượng giác',
          'Dãy số - Cấp số cộng - Cấp số nhân', 'Giới hạn - Hàm số liên tục', 'Đạo hàm',
          'Quan hệ song song trong không gian', 'Quan hệ vuông góc trong không gian',
          'Hàm số mũ - Hàm số lôgarit', 'Ứng dụng đạo hàm để khảo sát hàm số',
          'Nguyên hàm - Tích phân', 'Vectơ và hệ toạ độ trong không gian',
          'Phương trình mặt phẳng - đường thẳng - mặt cầu', 'Thống kê', 'Xác suất',
          // Bổ sung các chủ đề chi tiết theo đề thi thử THPT
          'Phương trình mũ',
          'Tích phân – Ứng dụng tính diện tích',
          'Cấp số nhân',
          'Phương pháp tọa độ trong không gian – Mặt cầu',
          'Ứng dụng đạo hàm – Tính đơn điệu',
          'Hình học không gian – Thể tích khối chóp',
          'Phương pháp tọa độ trong không gian – Mặt phẳng',
          'Nguyên hàm',
          'Thống kê – Số liệu ghép nhóm',
          'Tổ hợp',
          'Vectơ trong không gian – Tích vô hướng',
          'Hình học không gian – Góc giữa đường thẳng và mặt phẳng',
          'Ứng dụng tích phân – Bài toán thực tế',
          'Khảo sát hàm số – Hàm phân thức',
          'Xác suất có điều kiện – Công thức xác suất toàn phần, Bayes',
          'Phương pháp tọa độ trong không gian – Góc giữa hai đường thẳng',
          'Ứng dụng đạo hàm – Bài toán tối ưu thực tế',
          'Quy hoạch tuyến tính – Bài toán thực tế',
          'Tổ hợp – Xác suất',
          'Ứng dụng tích phân – Diện tích hình phẳng',
          'Hình học không gian – Khoảng cách'
        ],
        LY: [
          'Mở đầu Vật lý - Các đại lượng vật lý', 'Động học', 'Động lực học',
          'Công - Năng lượng - Công suất', 'Động lượng', 'Chuyển động tròn',
          'Biến dạng của vật rắn - Áp suất chất lưu', 'Chất khí - Khí lý tưởng',
          'Vật lý nhiệt - Nội năng', 'Điện trường', 'Dòng điện không đổi',
          'Từ trường', 'Cảm ứng điện từ', 'Dao động', 'Sóng',
          'Dòng điện xoay chiều', 'Lượng tử ánh sáng - Hiện tượng quang điện', 'Vật lý hạt nhân'
        ],
        HOA: [
          'Cấu tạo nguyên tử', 'Bảng tuần hoàn các nguyên tố hoá học', 'Liên kết hoá học',
          'Phản ứng oxi hoá - khử và năng lượng phản ứng', 'Tốc độ phản ứng', 'Cân bằng hoá học',
          'Nhóm Halogen', 'Nhóm Oxi - Lưu huỳnh', 'Đại cương hoá học hữu cơ', 'Hydrocarbon',
          'Dẫn xuất halogen - Alcohol - Phenol', 'Hợp chất carbonyl - Carboxylic acid',
          'Ester - Lipid', 'Carbohydrate', 'Amine - Amino acid - Protein', 'Polymer',
          'Đại cương về kim loại', 'Kim loại kiềm - Kiềm thổ - Nhôm',
          'Sắt và một số kim loại chuyển tiếp', 'Pin điện và điện phân'
        ],
        SINH: [
          'Sinh học tế bào', 'Trao đổi chất và chuyển hoá năng lượng ở sinh vật',
          'Cảm ứng ở sinh vật', 'Sinh trưởng và phát triển ở sinh vật', 'Sinh sản ở sinh vật',
          'Di truyền học phân tử (ADN - Gene)', 'Nhiễm sắc thể và cơ chế di truyền',
          'Quy luật di truyền', 'Di truyền quần thể',
          'Ứng dụng di truyền học (công nghệ gene, chọn giống)', 'Di truyền học người',
          'Tiến hoá', 'Sinh thái học cá thể và quần thể', 'Sinh thái học quần xã và hệ sinh thái'
        ],
        VAN: [
          'Truyện (truyện ngắn, tiểu thuyết)', 'Thơ hiện đại', 'Thơ Đường luật - Thơ trung đại',
          'Kí - Tuỳ bút - Tản văn', 'Kịch', 'Nghị luận xã hội', 'Nghị luận văn học',
          'Văn bản thông tin', 'Tiếng Việt - Phong cách ngôn ngữ'
        ],
        ANH: [
          'Ngữ âm - Trọng âm', 'Thì động từ', 'Câu điều kiện - Câu bị động - Câu gián tiếp',
          'Mệnh đề quan hệ', 'Từ loại - Cấu tạo từ (Word formation)', 'Từ vựng theo chủ đề',
          'Đọc hiểu (Reading)', 'Viết câu - Viết đoạn (Writing)', 'Chức năng giao tiếp'
        ],
        SU: [
          'Lịch sử thế giới cổ - trung đại', 'Các cuộc cách mạng công nghiệp',
          'Chủ nghĩa xã hội từ 1917 đến nay', 'Quá trình giành độc lập của các quốc gia Đông Nam Á',
          'Văn minh Việt Nam cổ - trung đại', 'Cách mạng tháng Tám năm 1945',
          'Kháng chiến chống Pháp (1945-1954)', 'Kháng chiến chống Mỹ (1954-1975)',
          'Việt Nam từ 1975 đến thời kỳ Đổi mới', 'ASEAN và hội nhập quốc tế',
          'Lịch sử bảo vệ chủ quyền biển đảo Việt Nam'
        ],
        DIA: [
          'Địa lý tự nhiên đại cương', 'Địa lý dân cư',
          'Địa lý nông nghiệp - lâm nghiệp - thuỷ sản', 'Địa lý công nghiệp',
          'Địa lý dịch vụ (giao thông, thương mại, du lịch)', 'Địa lý tự nhiên Việt Nam',
          'Địa lý dân cư Việt Nam', 'Các vùng kinh tế Việt Nam', 'Biển đảo Việt Nam',
          'Kỹ năng địa lý (biểu đồ - bản đồ - Atlat)', 'Địa lý khu vực và thế giới'
        ]
      };

      const topicRowsToInsert: [string, string][] = [];
      for (const [subjectCode, names] of Object.entries(defaultTopics)) {
        for (const name of names) {
          topicRowsToInsert.push([subjectCode, name]);
        }
      }

      if (topicRowsToInsert.length > 0) {
        await conn.query('INSERT IGNORE INTO topics (subject_code, name) VALUES ?', [topicRowsToInsert]);
        console.log(`✔ Đã đồng bộ ${topicRowsToInsert.length} chủ đề chuẩn vào CSDL (bỏ qua nếu đã tồn tại)`);
      }
    }
  } finally {
    await conn.end();
    // Đóng connection pool của seedExams để process thoát sạch
    await pool.end();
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
