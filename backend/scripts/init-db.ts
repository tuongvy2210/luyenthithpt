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
    const dropColumns = ['target_score', 'exam_date', 'study_hours_per_week', 'grade'];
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
      await conn.query('ALTER TABLE pending_users DROP COLUMN grade');
    } catch {
      // Bỏ qua nếu cột không tồn tại
    }

    // Migration loại bỏ cột grade khỏi bảng exams
    try {
      await conn.query('ALTER TABLE exams ADD KEY idx_exams_subject (subject_code)');
    } catch {
      // Ignore if already exists
    }
    try {
      await conn.query('ALTER TABLE exams DROP INDEX idx_exams_subject_grade');
    } catch {
      // Ignore if index does not exist
    }
    try {
      await conn.query('ALTER TABLE exams DROP COLUMN grade');
    } catch {
      // Ignore if column does not exist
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

      // Đồng bộ cài đặt hệ thống mặc định vào bảng system_settings
      const defaultSettingsSeed: [string, string, string, string, number, string][] = [
        ['siteName', 'general', 'STRING', 'ÔnThi THPT', 1, 'Tên hệ thống hiển thị trên tiêu đề, thanh điều hướng và email'],
        ['siteTagline', 'general', 'STRING', 'Học thông minh • Thi vững vàng — Nền tảng luyện thi THPT & ĐGNL chuẩn cấu trúc mới', 1, 'Khẩu hiệu nền tảng'],
        ['supportEmail', 'general', 'STRING', 'hotro@onthithpt.edu.vn', 1, 'Email hỗ trợ người dùng'],
        ['supportPhone', 'general', 'STRING', '1900 636 899', 1, 'Hotline tổng đài tư vấn'],
        ['address', 'general', 'STRING', 'Khu Công nghệ cao, TP. Thủ Đức, TP. Hồ Chí Minh', 1, 'Địa chỉ đơn vị vận hành'],
        ['copyrightText', 'general', 'STRING', '© 2026 ÔnThi THPT. Bảo lưu mọi quyền.', 1, 'Dòng bản quyền chân trang'],
        ['logoUrl', 'general', 'STRING', '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png', 1, 'Đường dẫn ảnh logo thương hiệu'],
        ['primaryColor', 'general', 'STRING', '#1d4ed8', 1, 'Màu sắc chủ đạo của giao diện'],
        ['timezone', 'general', 'STRING', 'Asia/Ho_Chi_Minh', 1, 'Múi giờ hệ thống'],
        ['bannerEnabled', 'general', 'BOOLEAN', 'true', 1, 'Bật/tắt thanh thông báo nổi đầu trang'],
        ['bannerType', 'general', 'STRING', 'info', 1, 'Loại thanh thông báo (info, warning, success)'],
        ['bannerText', 'general', 'STRING', 'Kỳ thi thử Tốt nghiệp THPT Quốc gia đợt 2 năm 2026 đã mở! Tham gia luyện đề ngay.', 1, 'Nội dung thông báo toàn hệ thống'],
        ['bannerLink', 'general', 'STRING', '/exams', 1, 'Đường dẫn điều hướng khi bấm vào banner'],
        ['defaultDuration', 'exam', 'NUMBER', '50', 0, 'Thời gian làm bài thi mặc định (phút)'],
        ['defaultTotalScore', 'exam', 'NUMBER', '10', 0, 'Thang điểm tối đa mặc định'],
        ['autoSubmitOnTimeout', 'exam', 'BOOLEAN', 'true', 0, 'Tự động thu bài khi hết giờ thi'],
        ['autoSaveDraftSeconds', 'exam', 'NUMBER', '10', 1, 'Chu kỳ tự động lưu bài làm nháp (giây)'],
        ['shuffleQuestions', 'exam', 'BOOLEAN', 'false', 0, 'Tự động xáo trộn thứ tự câu hỏi khi bắt đầu thi'],
        ['showExplanationImmediately', 'exam', 'BOOLEAN', 'true', 0, 'Hiển thị giải thích chi tiết ngay sau khi nộp bài'],
        ['allowRetakeExam', 'exam', 'BOOLEAN', 'true', 0, 'Cho phép thí sinh làm lại đề thi nhiều lần'],
        ['masteryThresholdPct', 'exam', 'NUMBER', '75', 0, 'Ngưỡng điểm tỷ lệ để đạt mức Thành thạo AI (%)'],
        ['weakTopicMinAnswered', 'exam', 'NUMBER', '5', 0, 'Số câu tối thiểu để hệ thống bắt đầu đánh giá chủ đề yếu'],
        ['part1PointPerQuestion', 'exam', 'NUMBER', '0.25', 0, 'Điểm mỗi câu trắc nghiệm nhiều lựa chọn (Phần 1)'],
        ['part2Score1Correct', 'exam', 'NUMBER', '0.1', 0, 'Điểm đúng 1 ý phần Đúng/Sai'],
        ['part2Score2Correct', 'exam', 'NUMBER', '0.25', 0, 'Điểm đúng 2 ý phần Đúng/Sai'],
        ['part2Score3Correct', 'exam', 'NUMBER', '0.5', 0, 'Điểm đúng 3 ý phần Đúng/Sai'],
        ['part2Score4Correct', 'exam', 'NUMBER', '1.0', 0, 'Điểm đúng cả 4 ý phần Đúng/Sai'],
        ['part3PointPerQuestion', 'exam', 'NUMBER', '0.5', 0, 'Điểm mỗi câu trả lời ngắn (Phần 3)'],
        ['allowRegistration', 'security', 'BOOLEAN', 'true', 1, 'Cho phép đăng ký tài khoản mới'],
        ['requireEmailOtp', 'security', 'BOOLEAN', 'true', 0, 'Bắt buộc xác thực email qua mã OTP'],
        ['allowGoogleLogin', 'security', 'BOOLEAN', 'true', 1, 'Cho phép đăng nhập nhanh qua Google OAuth'],
        ['googleClientId', 'security', 'STRING', '684920194821-bestthpt2026oauth.apps.googleusercontent.com', 1, 'Google OAuth Client ID công khai'],
        ['minPasswordLength', 'security', 'NUMBER', '8', 1, 'Độ dài tối thiểu của mật khẩu'],
        ['otpExpireMinutes', 'security', 'NUMBER', '10', 0, 'Thời gian hết hạn mã OTP (phút)'],
        ['jwtSessionDays', 'security', 'NUMBER', '7', 0, 'Thời hạn phiên đăng nhập JWT (ngày)'],
        ['maxLoginAttempts', 'security', 'NUMBER', '5', 0, 'Số lần đăng nhập sai tối đa trước khi tạm khóa'],
        ['lockoutDurationMinutes', 'security', 'NUMBER', '15', 0, 'Thời gian tạm khóa khi nhập sai nhiều lần (phút)'],
        ['smtpHost', 'email', 'STRING', 'smtp.gmail.com', 0, 'Địa chỉ máy chủ SMTP'],
        ['smtpPort', 'email', 'NUMBER', '587', 0, 'Cổng kết nối máy chủ SMTP'],
        ['smtpEncryption', 'email', 'STRING', 'STARTTLS', 0, 'Phương thức mã hóa SMTP'],
        ['smtpUsername', 'email', 'STRING', 'noreply@bestthpt.edu.vn', 0, 'Tên đăng nhập SMTP'],
        ['smtpPassword', 'email', 'STRING', 'app-password-xxxx-yyyy-zzzz', 0, 'Mật khẩu ứng dụng SMTP'],
        ['smtpFromName', 'email', 'STRING', 'BEST THPT - Hệ thống luyện thi', 0, 'Tên người gửi thư hiển thị'],
        ['notifyOtpEmail', 'email', 'BOOLEAN', 'true', 0, 'Gửi email mã OTP xác thực'],
        ['notifyWelcomeEmail', 'email', 'BOOLEAN', 'true', 0, 'Gửi thư chào mừng khi hoàn tất đăng ký'],
        ['notifyWeeklyReport', 'email', 'BOOLEAN', 'false', 0, 'Gửi báo cáo học tập định kỳ hàng tuần'],
        ['notifyAdminNewUser', 'email', 'BOOLEAN', 'false', 0, 'Thông báo cho admin khi có tài khoản mới'],
        ['maintenanceMode', 'maintenance', 'BOOLEAN', 'false', 1, 'Kích hoạt chế độ bảo trì hệ thống'],
        ['maintenanceEndTime', 'maintenance', 'STRING', '2026-11-10T23:00', 1, 'Thời gian dự kiến hoàn tất bảo trì'],
        ['maintenanceMessage', 'maintenance', 'STRING', 'Hệ thống đang nâng cấp ngân hàng câu hỏi và tối ưu hiệu năng chấm bài. Vui lòng quay lại sau ít phút.', 1, 'Thông điệp gửi tới người dùng khi đang bảo trì'],
        ['autoBackupDaily', 'maintenance', 'BOOLEAN', 'true', 0, 'Tự động sao lưu CSDL hàng ngày'],
        ['backupRetentionDays', 'maintenance', 'NUMBER', '30', 0, 'Thời gian lưu giữ file sao lưu (ngày)'],
      ];

      await conn.query(
        'INSERT IGNORE INTO system_settings (`key`, group_name, value_type, value, is_public, description) VALUES ?',
        [defaultSettingsSeed]
      );
      console.log(`✔ Đã đồng bộ ${defaultSettingsSeed.length} cài đặt hệ thống chuẩn vào CSDL (system_settings)`);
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
