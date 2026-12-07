// Xoá các môn ngoài phạm vi đồ án (Sinh học, Ngữ văn, Lịch sử, Địa lý) cùng toàn bộ dữ liệu đi kèm.
// Giai đoạn hiện tại đồ án chỉ làm 4 môn: Toán, Vật lý, Hoá học, Anh văn.
//
//   npm run db:remove-subjects              # chạy thử: chỉ đếm và in ra sẽ xoá gì, KHÔNG sửa CSDL
//   npm run db:remove-subjects -- --apply   # thực hiện (tự sao lưu ra file JSON trước khi xoá)
//
// Dữ liệu bị xoá: môn học, chủ đề, đề thi, câu hỏi, lượt làm bài + đáp án từng câu, lượt luyện tập
// + đáp án luyện tập, lộ trình ôn tập của các môn đó. Tài khoản học sinh và dữ liệu 4 môn còn lại giữ nguyên.
//
// Thứ tự xoá (theo khoá ngoại trong sql/schema.sql), tất cả trong MỘT transaction, sai số liệu thì ROLLBACK:
//   1. exams      -> tự xoá theo: questions, exam_attempts, attempt_answers, practice_answers của các câu đó
//   2. topics     -> tự xoá theo: practice_sessions, practice_answers; câu hỏi môn khác lỡ gắn chủ đề này thì về NULL
//   3. subjects   -> tự xoá theo: study_plans
// (topics và exams chặn xoá môn học nếu còn dữ liệu, nên phải xoá 2 bảng đó trước.)
//
// Không xoá file ảnh câu hỏi trong public/uploads/questions (file không gây lỗi; xoá tay nếu muốn).
import fs from 'fs';
import path from 'path';
import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool } from '../src/config/db';

const REMOVE = ['SINH', 'VAN', 'SU', 'DIA'];
const KEEP = ['TOAN', 'LY', 'HOA', 'ANH']; // chốt an toàn: không bao giờ xoá các môn này
const APPLY = process.argv.includes('--apply');

const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

async function rows(conn: PoolConnection, sql: string, params: unknown[]): Promise<RowDataPacket[]> {
  const [r] = await conn.query<RowDataPacket[]>(sql, params);
  return r;
}

/** Đọc toàn bộ dữ liệu sẽ bị xoá (dùng để đếm, sao lưu và kiểm tra lại sau khi xoá) */
async function collect(conn: PoolConnection, codes: string[]) {
  const subjects = await rows(conn, `SELECT * FROM subjects WHERE code IN (${inList(codes.length)})`, codes);
  const topics = await rows(conn, `SELECT * FROM topics WHERE subject_code IN (${inList(codes.length)})`, codes);
  const exams = await rows(conn, `SELECT * FROM exams WHERE subject_code IN (${inList(codes.length)})`, codes);
  const examIds = exams.map((e) => e.id as number);
  const topicIds = topics.map((t) => t.id as number);
  const none = [-1]; // IN () rỗng là lỗi cú pháp

  const questions = await rows(conn, `SELECT * FROM questions WHERE exam_id IN (${inList((examIds.length ? examIds : none).length)})`, examIds.length ? examIds : none);
  const questionIds = questions.map((q) => q.id as number);
  const attempts = await rows(conn, `SELECT * FROM exam_attempts WHERE exam_id IN (${inList((examIds.length ? examIds : none).length)})`, examIds.length ? examIds : none);
  const attemptIds = attempts.map((a) => a.id as number);
  const attemptAnswers = await rows(conn, `SELECT * FROM attempt_answers WHERE attempt_id IN (${inList((attemptIds.length ? attemptIds : none).length)})`, attemptIds.length ? attemptIds : none);
  const sessions = await rows(conn, `SELECT * FROM practice_sessions WHERE topic_id IN (${inList((topicIds.length ? topicIds : none).length)})`, topicIds.length ? topicIds : none);
  const sessionIds = sessions.map((s) => s.id as number);
  const sIds = sessionIds.length ? sessionIds : none;
  const qIds = questionIds.length ? questionIds : none;
  const practiceAnswers = await rows(
    conn,
    `SELECT * FROM practice_answers WHERE session_id IN (${inList(sIds.length)}) OR question_id IN (${inList(qIds.length)})`,
    [...sIds, ...qIds]
  );
  const studyPlans = await rows(conn, `SELECT * FROM study_plans WHERE subject_code IN (${inList(codes.length)})`, codes);

  // Câu hỏi thuộc đề của môn KHÁC nhưng lỡ gắn chủ đề của môn bị xoá: sẽ bị bỏ chủ đề (topic_id = NULL), không bị xoá
  const tIds = topicIds.length ? topicIds : none;
  const orphaned = await rows(
    conn,
    `SELECT q.id, q.exam_id, q.topic_id FROM questions q JOIN exams e ON e.id = q.exam_id
     WHERE q.topic_id IN (${inList(tIds.length)}) AND e.subject_code NOT IN (${inList(codes.length)})`,
    [...tIds, ...codes]
  );

  return { subjects, topics, exams, questions, attempts, attemptAnswers, sessions, practiceAnswers, studyPlans, orphaned };
}

type Collected = Awaited<ReturnType<typeof collect>>;

function printCounts(d: Collected) {
  const table: [string, number][] = [
    ['Môn học (subjects)', d.subjects.length],
    ['Chủ đề (topics)', d.topics.length],
    ['Đề thi (exams)', d.exams.length],
    ['Câu hỏi (questions)', d.questions.length],
    ['Lượt làm bài (exam_attempts)', d.attempts.length],
    ['Đáp án từng câu khi thi (attempt_answers)', d.attemptAnswers.length],
    ['Lượt luyện tập (practice_sessions)', d.sessions.length],
    ['Đáp án luyện tập (practice_answers)', d.practiceAnswers.length],
    ['Lộ trình ôn tập (study_plans)', d.studyPlans.length],
  ];
  for (const [label, n] of table) console.log(`  ${label.padEnd(44)} ${n}`);
  if (d.orphaned.length) {
    console.log(`  (Ngoài ra ${d.orphaned.length} câu hỏi của môn khác đang gắn chủ đề bị xoá sẽ được bỏ gắn chủ đề, không bị xoá.)`);
  }
  const learners = new Set([...d.attempts, ...d.sessions].map((r) => r.user_id as number));
  if (learners.size) console.log(`  Số học sinh có dữ liệu học tập bị mất ở các môn này: ${learners.size}`);
}

async function main() {
  if (REMOVE.some((c) => KEEP.includes(c))) throw new Error('Danh sách xoá chứa môn cần giữ, dừng lại.');

  const conn = await pool.getConnection();
  try {
    console.log(APPLY ? '*** CHẾ ĐỘ THỰC HIỆN (--apply) ***' : '*** CHẠY THỬ: không sửa dữ liệu ***');
    console.log(`Môn sẽ xoá: ${REMOVE.join(', ')}. Môn giữ lại: ${KEEP.join(', ')}.\n`);

    const before = await collect(conn, REMOVE);
    if (before.subjects.length === 0 && before.topics.length === 0 && before.exams.length === 0) {
      console.log('CSDL không còn dữ liệu của các môn này. Không có gì để xoá.');
      return;
    }
    console.log('Sẽ xoá:');
    printCounts(before);

    if (!APPLY) {
      console.log('\nĐây là chạy thử. Kiểm tra số liệu ở trên rồi chạy lại với --apply để xoá thật.');
      return;
    }

    // ---------- Sao lưu toàn bộ dữ liệu sẽ xoá ----------
    const backupDir = path.resolve(__dirname, '../../../backup-db');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `remove-subjects-${stamp}.json`);
    fs.writeFileSync(backupFile, JSON.stringify({ removedAt: new Date().toISOString(), subjects: REMOVE, data: before }, null, 2), 'utf8');
    console.log(`\nĐã sao lưu: ${backupFile}`);

    // ---------- Xoá trong một transaction ----------
    await conn.beginTransaction();
    try {
      const ph = inList(REMOVE.length);
      const [ex] = await conn.query(`DELETE FROM exams WHERE subject_code IN (${ph})`, REMOVE);
      const [tp] = await conn.query(`DELETE FROM topics WHERE subject_code IN (${ph})`, REMOVE);
      const [sb] = await conn.query(`DELETE FROM subjects WHERE code IN (${ph})`, REMOVE);
      console.log(`Đã xoá ${(ex as any).affectedRows} đề thi, ${(tp as any).affectedRows} chủ đề, ${(sb as any).affectedRows} môn học (kèm dữ liệu liên quan).`);

      // Kiểm tra lại: không còn dòng nào thuộc các môn bị xoá, dữ liệu 4 môn giữ lại không đổi
      const after = await collect(conn, REMOVE);
      const left = Object.entries(after)
        .filter(([k, v]) => k !== 'orphaned' && (v as RowDataPacket[]).length > 0)
        .map(([k, v]) => `${k}=${(v as RowDataPacket[]).length}`);
      if (left.length) throw new Error(`Vẫn còn dữ liệu sau khi xoá: ${left.join(', ')}`);
      const kept = await rows(conn, `SELECT code FROM subjects WHERE code IN (${inList(KEEP.length)})`, KEEP);
      console.log(`Môn còn lại trong CSDL: ${kept.map((r) => r.code).join(', ') || '(chưa có)'}`);

      await conn.commit();
      console.log('\n✔ Hoàn tất. Nếu cần khôi phục, dữ liệu đã xoá nằm trong file sao lưu ở trên.');
    } catch (err) {
      await conn.rollback();
      console.error('\n✖ LỖI, ĐÃ ROLLBACK (không có thay đổi nào được lưu).');
      throw err;
    }
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
