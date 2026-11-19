import { pool } from '../src/config/db';
import { RowDataPacket } from 'mysql2';

// Danh sách chủ đề Toán hiện hành (9 chủ đề theo chương). Các chủ đề chi tiết cũ đã được gộp,
// xem scripts/merge-toan-topics.ts. Chạy lại script này an toàn (INSERT IGNORE).
const MISSING_MATH_TOPICS = [
  'Hàm số, bất phương trình và quy hoạch tuyến tính',
  'Lượng giác, vectơ và hình học phẳng',
  'Dãy số và giới hạn',
  'Đạo hàm và khảo sát hàm số',
  'Mũ và Lôgarit',
  'Nguyên hàm và Tích phân',
  'Hình học không gian',
  'Toạ độ trong không gian Oxyz',
  'Tổ hợp, Xác suất và Thống kê',
];

async function seedMissingTopics() {
  console.log(`→ Bắt đầu seed ${MISSING_MATH_TOPICS.length} chủ đề môn TOAN vào CSDL...`);

  const values = MISSING_MATH_TOPICS.map((name) => ['TOAN', name]);

  const [result] = await pool.query<any>(
    'INSERT IGNORE INTO topics (subject_code, name) VALUES ?',
    [values]
  );

  console.log(`✔ Đã thực thi INSERT IGNORE. Số dòng bị ảnh hưởng: ${result.affectedRows}`);

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) as cnt FROM topics WHERE subject_code = "TOAN"'
  );
  console.log(`✔ Tổng số chủ đề môn TOAN hiện tại trong database: ${rows[0].cnt}`);

  const [insertedRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name FROM topics WHERE subject_code = "TOAN" AND name IN (?)',
    [MISSING_MATH_TOPICS]
  );

  console.log(`✔ Đã xác nhận ${insertedRows.length}/${MISSING_MATH_TOPICS.length} chủ đề đang tồn tại trong DB.`);
}

seedMissingTopics()
  .catch((err) => {
    console.error('✖ Lỗi khi seed topics:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
