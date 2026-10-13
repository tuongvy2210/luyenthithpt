import { pool } from '../src/config/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const SUBJECTS = [
  { code: 'TOAN', name: 'Toán', isHot: true, orderIndex: 1 },
  { code: 'ANH', name: 'Anh văn', isHot: true, orderIndex: 2 },
  { code: 'LY', name: 'Vật lý', isHot: false, orderIndex: 3 },
  { code: 'HOA', name: 'Hoá học', isHot: false, orderIndex: 4 },
  { code: 'SINH', name: 'Sinh học', isHot: false, orderIndex: 5 },
  { code: 'VAN', name: 'Ngữ văn', isHot: true, orderIndex: 6 },
  { code: 'SU', name: 'Lịch sử', isHot: false, orderIndex: 7 },
  { code: 'DIA', name: 'Địa lý', isHot: false, orderIndex: 8 },
];

const EXAM_TYPES = ['THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK'] as const;

const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS = ['a', 'b', 'c', 'd'];

function toanQuestionSource() {
  return {
    I: [
      { content: 'Mệnh đề toán học nào sau đây là mệnh đề sai?', options: ['Số 2 là số nguyên.', 'Số 2 là số hữu tỉ.', 'Số 2 là số hữu tỉ dương.', 'Số 2 không là số nguyên tố.'], correct: 3 },
      { content: 'Cho hai tập hợp A và B. Tập hợp A ∩ B là', options: ['tập hợp tất cả các phần tử thuộc A hoặc thuộc B.', 'tập hợp tất cả các phần tử vừa thuộc A vừa thuộc B.', 'tập hợp các phần tử thuộc A nhưng không thuộc B.', 'tập hợp tất cả các phần tử thuộc B nhưng không thuộc A.'], correct: 1 },
      { content: 'Tập hợp rỗng là', options: ['tập hợp có đúng 1 phần tử.', 'tập hợp có đúng 2 phần tử.', 'tập hợp có vô số phần tử.', 'tập hợp không có phần tử nào.'], correct: 3 },
      { content: 'Cho hai tập hợp A và B khác ∅. Tập hợp A là tập hợp con của tập hợp B khi và chỉ khi', options: ['có một phần tử của A là phần tử của B.', 'mọi phần tử của B đều là phần tử của A.', 'mọi phần tử của A đều là phần tử của B.', 'hiệu của A và B là tập hợp khác rỗng.'], correct: 2 },
      { content: 'Với hai vectơ bất kì a, b và số thực k, phát biểu nào sau đây đúng?', options: ['k(a + b) = ka + kb.', 'k(a + b) = ak + bk.', '(a + b)k = ak + bk.', 'k(a + b) = ka + bk.'], correct: 0 },
      { content: 'Cho góc nhọn α tùy ý. Phát biểu nào sau đây là đúng?', options: ['sin(90° − α) = cos α.', 'sin(90° − α) = sin α.', 'sin(90° − α) = −sin α.', 'sin(90° − α) = −cos α.'], correct: 0 },
      { content: 'Cho góc nhọn α tùy ý. Phát biểu nào sau đây là đúng?', options: ['cos(180° − α) = cos α.', 'cos(180° − α) = sin α.', 'cos(180° − α) = −cos α.', 'cos(180° − α) = −sin α.'], correct: 2 },
      { content: 'Cho G là trọng tâm tam giác ABC và điểm M tùy ý. Phát biểu nào sau đây là đúng?', options: ['MA + MB + MC = 0.', 'MA + MB + MC = MG.', 'MA + MB + MC = 2MG.', 'MA + MB + MC = 3MG.'], correct: 3 },
      { content: 'Cho tam giác nhọn ABC nội tiếp đường tròn bán kính R. Phát biểu nào sau đây là đúng?', options: ['BC/sin A = 2R.', 'BC/cos A = 2R.', 'AB/cos A = 2R.', 'AB/sin A = 2R.'], correct: 0 },
      { content: 'Cho tam giác ABC. Phát biểu nào sau đây là đúng?', options: ['BC² = AB² + AC² + 2.AB.AC.cos A.', 'BC² = AB² + AC² − 2.AB.AC.cos A.', 'BC² = AB² + AC² + 2.AB.AC.sin A.', 'BC² = AB² + AC² − 2.AB.AC.sin A.'], correct: 1 },
      { content: 'Cho đoạn thẳng AB và điểm M thuộc đường thẳng AB sao cho 2MA = 3MB. Phát biểu nào sau đây đúng?', options: ['2.vectơ MA = 3.vectơ MB.', '2.vectơ MA = −3.vectơ MB.', '2.vectơ AB = 3.vectơ AM.', '3.vectơ BM = vectơ BA.'], correct: 1 },
      { content: 'Cho hệ bất phương trình bậc nhất hai ẩn có miền nghiệm là tứ giác OABC. Giá trị lớn nhất của biểu thức L = 2x + y bằng bao nhiêu?', options: ['6', '7', '8', '5'], correct: 1 },
    ],
    II: [
      {
        content: 'Một cuộc thi bắn cung có 20 người tham gia. Trong lần bắn đầu tiên có 18 người bắn trúng mục tiêu. Trong lần bắn thứ hai có 15 người bắn trúng mục tiêu. Trong lần bắn thứ ba chỉ còn 10 người bắn trúng mục tiêu.',
        statements: [
          { text: 'Số người bắn trượt mục tiêu trong lần đầu tiên là 2.', correct: true },
          { text: 'Số người bắn trượt mục tiêu trong lần bắn thứ hai là 6.', correct: false },
          { text: 'Số người bắn trượt mục tiêu trong lần bắn thứ nhất và thứ hai nhiều nhất là 8.', correct: false },
          { text: 'Số người bắn trúng mục tiêu trong cả ba lần bắn ít nhất là 3.', correct: true },
        ],
      },
      {
        content: 'Cho tứ giác ABCD có M, N lần lượt là trung điểm của các cạnh AB, CD. Gọi O là trung điểm của đoạn thẳng MN và G là trọng tâm tam giác ABC.',
        statements: [
          { text: 'vectơ DA + vectơ DB = 2.vectơ DM.', correct: true },
          { text: 'vectơ DA + vectơ DB + vectơ DC = 2.vectơ DO.', correct: false },
          { text: 'vectơ DA + vectơ DB + vectơ DC = 2.vectơ DG.', correct: false },
          { text: 'vectơ DO = 2.vectơ DG.', correct: false },
        ],
      },
      {
        content: 'Cho hình bình hành ABCD. Gọi O là giao điểm của AC và BD.',
        statements: [
          { text: 'vectơ OA và vectơ OC là hai vectơ đối nhau.', correct: true },
          { text: 'vectơ OB và vectơ DO là hai vectơ đối nhau.', correct: false },
          { text: 'vectơ OA + vectơ OC = vectơ OB + vectơ OD.', correct: true },
          { text: 'vectơ OA + vectơ OB + vectơ OC + vectơ OD = vectơ AD + vectơ CB.', correct: true },
        ],
      },
      {
        content: 'Lớp 10A có 40 học sinh, trong đó có 27 học sinh tham gia câu lạc bộ bóng rổ và 25 học sinh tham gia câu lạc bộ bóng đá.',
        statements: [
          { text: 'Số học sinh tham gia câu lạc bộ bóng rổ hoặc bóng đá nhiều nhất là 40.', correct: true },
          { text: 'Số học sinh tham gia cả hai câu lạc bộ bóng rổ và bóng đá ít nhất là 10.', correct: false },
          { text: 'Số học sinh không tham gia cả hai câu lạc bộ bóng rổ và bóng đá ít nhất là 1.', correct: false },
          { text: 'Số học sinh không tham gia cả hai câu lạc bộ bóng rổ và bóng đá nhiều nhất là 10.', correct: false },
        ],
      },
    ],
    III: [
      { content: 'Cho hình chữ nhật ABCD có AB = 4, AD = 6. Độ dài của vectơ u = vectơ AB + vectơ AC bằng bao nhiêu?', answer: '10' },
      { content: 'Để đo khoảng cách từ vị trí A đến vị trí B ở hai bên bờ hồ, bạn Hà đo khoảng cách AC và các góc BAC, BCA. Kết quả nhận được là AC = 21m, góc BAC = 58°, góc BCA = 80°. Khoảng cách từ vị trí A đến vị trí B là bao nhiêu mét (làm tròn đến hàng đơn vị)?', answer: '31' },
      { content: 'Hai tàu đánh cá cùng xuất phát từ bến A, đi theo hai hướng tạo với nhau góc 60°. Tàu thứ nhất chạy với tốc độ 8 hải lí/giờ, tàu thứ hai chạy với tốc độ 12 hải lí/giờ. Sau đúng 2 giờ, khoảng cách giữa hai tàu là bao nhiêu hải lí (làm tròn đến hàng đơn vị)?', answer: '21' },
      { content: 'Có 100 tấm thẻ đánh số thứ tự từ 1 đến 100, đặt ngửa trên bàn. Lần thứ nhất lật ngược các thẻ có số thứ tự chia hết cho 2, lần thứ hai lật ngược tiếp các thẻ có số thứ tự chia hết cho 5. Hỏi sau lần thứ hai, có bao nhiêu tấm thẻ được đặt sấp?', answer: '50' },
      { content: 'Hộp thực phẩm A cần 0,2kg cà chua và 0,1kg thịt; hộp B cần 0,2kg cà chua và 0,3kg thịt. Lợi nhuận mỗi hộp A, B lần lượt là 4 000 và 5 000 đồng. Có 2kg cà chua và 2kg thịt, lợi nhuận lớn nhất thu được là bao nhiêu nghìn đồng?', answer: '45' },
      { content: 'Một công nhân hoàn thiện 1 bàn hết 120 phút, 1 ghế hết 30 phút. Xưởng có 4 công nhân, mỗi người làm không quá 6 giờ/ngày; mỗi bàn lãi 200 nghìn, mỗi ghế lãi 75 nghìn, số ghế không vượt quá 4 lần số bàn. Lợi nhuận lớn nhất trong một ngày là bao nhiêu triệu đồng?', answer: '3' },
    ],
  };
}

function genericQuestionSource(examId: number, subjectName: string, title: string) {
  const src: {
    I: Array<{ content: string; options: string[]; correct: number }>;
    II: Array<{ content: string; statements: Array<{ text: string; correct: boolean }> }>;
    III: Array<{ content: string; answer: string }>;
  } = { I: [], II: [], III: [] };

  for (let i = 1; i <= 12; i++) {
    const correct = (examId * 7 + i * 3) % 4;
    src.I.push({
      content: `Câu ${i} môn ${subjectName}: Đây là câu hỏi trắc nghiệm minh họa theo cấu trúc đề "${title}".`,
      options: OPTION_KEYS.map((k) => `Phương án lựa chọn ${k}`),
      correct,
    });
  }

  for (let i = 1; i <= 4; i++) {
    src.II.push({
      content: `Câu ${i} (Đúng/Sai) môn ${subjectName}: Nhận định đánh giá theo chủ đề bài thi "${title}".`,
      statements: STATEMENT_KEYS.map((k, idx) => ({
        text: `Ý ${k}) Mệnh đề đánh giá số ${idx + 1}.`,
        correct: (examId + i + idx) % 2 === 0,
      })),
    });
  }

  for (let i = 1; i <= 6; i++) {
    src.III.push({
      content: `Câu ${i} (Trả lời ngắn) môn ${subjectName}: Tính giá trị đại lượng trong đề "${title}".`,
      answer: String(((examId * 11 + i * 5) % 90) + 10),
    });
  }

  return src;
}

export async function seedExams(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    console.log('→ Bắt đầu khởi tạo dữ liệu kho đề thi...');

    // 1. Tạo bảng nếu chưa có
    await conn.query(`
      CREATE TABLE IF NOT EXISTS subjects (
        id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code        VARCHAR(20) NOT NULL,
        name        VARCHAR(100) NOT NULL,
        is_hot      TINYINT(1) NOT NULL DEFAULT 0,
        order_index INT NOT NULL DEFAULT 0,
        created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_subjects_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exams (
        id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
        title            VARCHAR(255) NOT NULL,
        subject_code     VARCHAR(20) NOT NULL,
        grade            TINYINT UNSIGNED NOT NULL,
        exam_type        ENUM('THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK') NOT NULL DEFAULT 'THPT',
        duration_minutes INT NOT NULL DEFAULT 90,
        total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00,
        question_count   INT NOT NULL DEFAULT 22,
        attempt_count    INT NOT NULL DEFAULT 0,
        description      TEXT NULL,
        is_published     TINYINT(1) NOT NULL DEFAULT 1,
        created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_exams_subject_grade (subject_code, grade),
        KEY idx_exams_type (exam_type),
        KEY idx_exams_created (created_at),
        CONSTRAINT fk_exams_subject FOREIGN KEY (subject_code) REFERENCES subjects (code) ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
        exam_id             INT UNSIGNED NOT NULL,
        part                ENUM('I', 'II', 'III') NOT NULL,
        order_index         INT NOT NULL,
        type                ENUM('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER') NOT NULL,
        content             TEXT NOT NULL,
        options_json        JSON NULL,
        statements_json     JSON NULL,
        correct_answer_json JSON NOT NULL,
        points              DECIMAL(4,2) NOT NULL,
        explanation         TEXT NULL,
        created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_questions_exam_part_order (exam_id, part, order_index),
        CONSTRAINT fk_questions_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS exam_attempts (
        id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id          INT UNSIGNED NOT NULL,
        exam_id          INT UNSIGNED NOT NULL,
        score            DECIMAL(4,2) NOT NULL DEFAULT 0.00,
        total_score      DECIMAL(4,2) NOT NULL DEFAULT 10.00,
        correct_count    INT NOT NULL DEFAULT 0,
        total_questions  INT NOT NULL DEFAULT 0,
        duration_seconds INT NOT NULL DEFAULT 0,
        submitted_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_attempts_user_exam (user_id, exam_id),
        KEY idx_attempts_user_submitted (user_id, submitted_at),
        CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_attempts_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS attempt_answers (
        id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
        attempt_id        INT UNSIGNED NOT NULL,
        question_id       INT UNSIGNED NOT NULL,
        user_answer_json  JSON NULL,
        is_correct        TINYINT(1) NOT NULL DEFAULT 0,
        correct_sub_count TINYINT NULL,
        earned_points     DECIMAL(4,2) NOT NULL DEFAULT 0.00,
        max_points        DECIMAL(4,2) NOT NULL DEFAULT 0.00,
        PRIMARY KEY (id),
        KEY idx_attempt_answers_attempt (attempt_id, question_id),
        CONSTRAINT fk_answers_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts (id) ON DELETE CASCADE,
        CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Seed Subjects
    for (const s of SUBJECTS) {
      await conn.query(
        `INSERT INTO subjects (code, name, is_hot, order_index)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), is_hot = VALUES(is_hot), order_index = VALUES(order_index)`,
        [s.code, s.name, s.isHot ? 1 : 0, s.orderIndex]
      );
    }
    console.log('✔ Đã seed bảng subjects (8 môn học)');

    // 3. Kiểm tra xem đã có exams chưa
    const [examCountRows] = await conn.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM exams');
    const examCount = Number(examCountRows[0]?.count || 0);

    if (examCount === 0) {
      console.log('→ Chưa có đề thi nào, tiến hành tạo danh sách đề thi và ngân hàng câu hỏi...');
      for (let si = 0; si < SUBJECTS.length; si++) {
        const s = SUBJECTS[si];
        for (let n = 1; n <= 6; n++) {
          const grade = 10 + ((n + si) % 3);
          const type = grade === 12 ? (n % 4 === 0 ? 'DGNL_HCM' : 'THPT') : 'THPT';
          const title = type !== 'THPT'
            ? `Đề ĐGNL ĐHQG TP.HCM - Môn ${s.name} - Đề số ${String(n).padStart(2, '0')}`
            : `Đề thi thử ${grade === 12 ? 'tốt nghiệp THPT 2026' : `lớp ${grade}`} môn ${s.name} - Đề số ${String(n).padStart(2, '0')}`;

          const [insExamResult] = await conn.query<ResultSetHeader>(
            `INSERT INTO exams (title, subject_code, grade, exam_type, duration_minutes, total_score, question_count, attempt_count, description)
             VALUES (?, ?, ?, ?, 90, 10.00, 22, ?, ?)`,
            [
              title,
              s.code,
              grade,
              type,
              300 + ((n * 137 + si * 71) % 2200),
              `Đề gồm 3 phần theo đúng cấu trúc đề minh hoạ của Bộ GD&ĐT: trắc nghiệm nhiều phương án, trắc nghiệm đúng/sai và trắc nghiệm trả lời ngắn. Làm bài, nộp bài và xem lời giải chi tiết ngay sau khi hoàn thành.`,
            ]
          );

          const examId = insExamResult.insertId;
          const qSrc = s.code === 'TOAN' ? toanQuestionSource() : genericQuestionSource(examId, s.name, title);

          // Insert Part I: MCQ (12 câu)
          for (let i = 0; i < qSrc.I.length; i++) {
            const item = qSrc.I[i];
            const opts = OPTION_KEYS.map((k, idx) => ({ key: k, text: item.options[idx] }));
            const correctKey = OPTION_KEYS[item.correct];
            await conn.query(
              `INSERT INTO questions (exam_id, part, order_index, type, content, options_json, correct_answer_json, points)
               VALUES (?, 'I', ?, 'MCQ', ?, ?, ?, 0.25)`,
              [examId, i + 1, item.content, JSON.stringify(opts), JSON.stringify(correctKey)]
            );
          }

          // Insert Part II: TRUE_FALSE (4 câu)
          for (let i = 0; i < qSrc.II.length; i++) {
            const item = qSrc.II[i];
            const stmts = STATEMENT_KEYS.map((k, idx) => ({ key: k, text: item.statements[idx].text }));
            const correctMap: Record<string, boolean> = {};
            STATEMENT_KEYS.forEach((k, idx) => {
              correctMap[k] = item.statements[idx].correct;
            });
            await conn.query(
              `INSERT INTO questions (exam_id, part, order_index, type, content, statements_json, correct_answer_json, points)
               VALUES (?, 'II', ?, 'TRUE_FALSE', ?, ?, ?, 1.00)`,
              [examId, i + 1, item.content, JSON.stringify(stmts), JSON.stringify(correctMap)]
            );
          }

          // Insert Part III: SHORT_ANSWER (6 câu)
          for (let i = 0; i < qSrc.III.length; i++) {
            const item = qSrc.III[i];
            await conn.query(
              `INSERT INTO questions (exam_id, part, order_index, type, content, correct_answer_json, points)
               VALUES (?, 'III', ?, 'SHORT_ANSWER', ?, ?, 0.50)`,
              [examId, i + 1, item.content, JSON.stringify(item.answer)]
            );
          }
        }
      }
      console.log('✔ Đã seed danh sách đề thi và câu hỏi chuẩn cấu trúc 3 phần BGD 2025!');
    } else {
      console.log(`• Đã có ${examCount} đề thi trong CSDL, không cần seed lại`);
    }
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  seedExams()
    .then(() => {
      console.log('✔ Khởi tạo kho đề thi hoàn tất!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('✖ Lỗi khi seed kho đề thi:', err);
      process.exit(1);
    });
}
