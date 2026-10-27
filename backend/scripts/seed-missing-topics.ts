import { pool } from '../src/config/db';
import { RowDataPacket } from 'mysql2';

const MISSING_MATH_TOPICS = [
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
  'Hình học không gian – Khoảng cách',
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
