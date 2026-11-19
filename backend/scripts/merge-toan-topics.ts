// Gộp các chủ đề môn Toán thành 9 chủ đề theo chương (một lần, có sao lưu và tự hoàn tác nếu số liệu không khớp).
//
//   npx tsx scripts/merge-toan-topics.ts           # chạy thử: chỉ in kế hoạch, KHÔNG sửa DB
//   npx tsx scripts/merge-toan-topics.ts --apply   # thực hiện (tự sao lưu trước)
//
// Thứ tự an toàn: chuyển câu hỏi + lượt luyện tập sang chủ đề giữ lại -> kiểm tra không còn tham chiếu
// -> xoá chủ đề thừa -> đổi tên. Toàn bộ nằm trong một transaction; sai số liệu thì ROLLBACK.
// (FK: questions.topic_id = ON DELETE SET NULL, practice_sessions.topic_id = ON DELETE CASCADE,
//  nên không được xoá chủ đề trước khi chuyển dữ liệu.)
import fs from 'fs';
import path from 'path';
import { pool } from '../src/config/db';
import { RowDataPacket } from 'mysql2';

const SUBJECT = 'TOAN';

interface Group {
  name: string; // tên chủ đề mới
  keep: number; // id chủ đề được giữ lại (đổi tên)
  members: number[]; // tất cả id gộp vào nhóm (gồm cả keep)
}

const GROUPS: Group[] = [
  { name: 'Hàm số, bất phương trình và quy hoạch tuyến tính', keep: 2, members: [2, 3, 146, 137, 138, 147, 136, 132] },
  { name: 'Lượng giác, vectơ và hình học phẳng', keep: 7, members: [7, 144, 4, 5, 150, 151, 6, 152, 140, 153, 139] },
  { name: 'Dãy số và giới hạn', keep: 8, members: [8, 117, 9, 113, 143, 154] },
  { name: 'Đạo hàm và khảo sát hàm số', keep: 14, members: [14, 119, 128, 131, 10] },
  { name: 'Mũ và Lôgarit', keep: 13, members: [13, 115] },
  { name: 'Nguyên hàm và Tích phân', keep: 15, members: [15, 122, 116, 127, 134] },
  { name: 'Hình học không gian', keep: 12, members: [12, 11, 120, 126, 135] },
  { name: 'Toạ độ trong không gian Oxyz', keep: 17, members: [17, 16, 118, 121, 125, 130, 145] },
  { name: 'Tổ hợp, Xác suất và Thống kê', keep: 19, members: [19, 18, 123, 124, 133, 129, 141, 142, 148, 149] },
];

const APPLY = process.argv.includes('--apply');

function fail(msg: string): never {
  throw new Error(msg);
}

async function main() {
  const conn = await pool.getConnection();
  try {
    console.log(APPLY ? '*** CHẾ ĐỘ THỰC HIỆN (--apply) ***' : '*** CHẠY THỬ: không sửa dữ liệu ***');

    // ---------- 1. Đọc trạng thái hiện tại ----------
    const [topics] = await conn.query<RowDataPacket[]>(
      'SELECT id, name FROM topics WHERE subject_code = ? ORDER BY id',
      [SUBJECT]
    );
    const topicById = new Map<number, string>(topics.map((t) => [t.id as number, t.name as string]));
    const ids = topics.map((t) => t.id as number);

    const [qRows] = await conn.query<RowDataPacket[]>(
      `SELECT q.id, q.topic_id FROM questions q WHERE q.topic_id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    const [sRows] = await conn.query<RowDataPacket[]>(
      `SELECT * FROM practice_sessions WHERE topic_id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    const qCount = new Map<number, number>();
    for (const r of qRows) qCount.set(r.topic_id, (qCount.get(r.topic_id) ?? 0) + 1);
    const sCount = new Map<number, number>();
    for (const r of sRows) sCount.set(r.topic_id, (sCount.get(r.topic_id) ?? 0) + 1);

    const totalQuestions = qRows.length;
    const totalSessions = sRows.length;

    // ---------- 2. Kiểm tra kế hoạch ----------
    const seen = new Map<number, string>();
    for (const g of GROUPS) {
      if (!g.members.includes(g.keep)) fail(`Nhóm "${g.name}": keep ${g.keep} không nằm trong members`);
      if (!topicById.has(g.keep)) fail(`Nhóm "${g.name}": chủ đề giữ lại id ${g.keep} không tồn tại trong DB`);
      for (const id of g.members) {
        if (seen.has(id)) fail(`id ${id} xuất hiện ở hai nhóm: "${seen.get(id)}" và "${g.name}"`);
        seen.set(id, g.name);
      }
    }
    const unmapped = ids.filter((id) => !seen.has(id));
    if (unmapped.length) {
      fail(`Có chủ đề Toán chưa nằm trong nhóm nào (có thể ai đó vừa thêm): ${unmapped.map((i) => `${i}:${topicById.get(i)}`).join(' | ')}`);
    }
    const names = GROUPS.map((g) => g.name);
    if (new Set(names).size !== names.length) fail('Tên chủ đề mới bị trùng nhau');
    const keepIds = new Set(GROUPS.map((g) => g.keep));
    for (const g of GROUPS) {
      for (const [id, nm] of topicById) {
        if (!keepIds.has(id) && !g.members.includes(id) && nm === g.name) fail(`Tên mới "${g.name}" trùng chủ đề id ${id}`);
      }
    }

    // ---------- 3. In kế hoạch ----------
    console.log(`\nHiện có ${topics.length} chủ đề Toán, ${totalQuestions} câu hỏi gắn chủ đề, ${totalSessions} lượt luyện tập.\n`);
    const expected: Array<{ keep: number; name: string; q: number; s: number; remove: number[] }> = [];
    for (const g of GROUPS) {
      const present = g.members.filter((id) => topicById.has(id));
      const q = present.reduce((s, id) => s + (qCount.get(id) ?? 0), 0);
      const s = present.reduce((x, id) => x + (sCount.get(id) ?? 0), 0);
      const remove = present.filter((id) => id !== g.keep);
      expected.push({ keep: g.keep, name: g.name, q, s, remove });
      console.log(`[giữ id ${g.keep}] "${topicById.get(g.keep)}"  ->  "${g.name}"`);
      console.log(`    gộp ${remove.length} chủ đề: ${remove.map((id) => `${id}(${qCount.get(id) ?? 0})`).join(', ') || '(không có)'}  | tổng sau gộp: ${q} câu, ${s} lượt luyện`);
    }
    const expectedTotalQ = expected.reduce((s, e) => s + e.q, 0);
    const expectedTotalS = expected.reduce((s, e) => s + e.s, 0);
    console.log(`\nTổng kỳ vọng sau gộp: ${expectedTotalQ} câu (hiện ${totalQuestions}), ${expectedTotalS} lượt luyện (hiện ${totalSessions}), ${GROUPS.length} chủ đề.`);
    if (expectedTotalQ !== totalQuestions || expectedTotalS !== totalSessions) fail('Tổng kỳ vọng không khớp hiện trạng, dừng lại');

    if (!APPLY) {
      console.log('\nChạy thử xong, chưa thay đổi gì. Thêm --apply để thực hiện.');
      return;
    }

    // ---------- 4. Sao lưu (ngoài thư mục git) ----------
    const backupDir = path.resolve(__dirname, '../../../backup-db');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `toan-topics-${stamp}.json`);
    fs.writeFileSync(
      backupFile,
      JSON.stringify(
        {
          note: 'Sao lưu trước khi gộp chủ đề Toán. Khôi phục: tạo lại topics (id,name), UPDATE questions.topic_id theo "questions", chèn lại practice_sessions.',
          topics,
          questions: qRows.map((r) => ({ id: r.id, topic_id: r.topic_id })),
          practice_sessions: sRows,
        },
        null,
        2
      ),
      'utf8'
    );
    console.log(`\nĐã sao lưu: ${backupFile}`);

    // ---------- 5. Thực hiện trong một transaction ----------
    await conn.beginTransaction();
    try {
      for (const e of expected) {
        if (e.remove.length === 0) continue;
        const ph = e.remove.map(() => '?').join(',');
        await conn.query(`UPDATE questions SET topic_id = ? WHERE topic_id IN (${ph})`, [e.keep, ...e.remove]);
        await conn.query(`UPDATE practice_sessions SET topic_id = ? WHERE topic_id IN (${ph})`, [e.keep, ...e.remove]);

        // Không còn tham chiếu tới các chủ đề sắp xoá
        const [leftQ] = await conn.query<RowDataPacket[]>(`SELECT COUNT(*) n FROM questions WHERE topic_id IN (${ph})`, e.remove);
        const [leftS] = await conn.query<RowDataPacket[]>(`SELECT COUNT(*) n FROM practice_sessions WHERE topic_id IN (${ph})`, e.remove);
        if (Number(leftQ[0].n) !== 0 || Number(leftS[0].n) !== 0) fail(`Nhóm "${e.name}" vẫn còn tham chiếu tới chủ đề sắp xoá`);

        await conn.query(`DELETE FROM topics WHERE subject_code = ? AND id IN (${ph})`, [SUBJECT, ...e.remove]);
      }
      for (const e of expected) {
        await conn.query('UPDATE topics SET name = ? WHERE id = ? AND subject_code = ?', [e.name, e.keep, SUBJECT]);
      }

      // ---------- 6. Kiểm tra sau khi gộp (sai thì rollback) ----------
      const [after] = await conn.query<RowDataPacket[]>(
        `SELECT t.id, t.name, COUNT(q.id) q, (SELECT COUNT(*) FROM practice_sessions ps WHERE ps.topic_id = t.id) s
         FROM topics t LEFT JOIN questions q ON q.topic_id = t.id WHERE t.subject_code = ? GROUP BY t.id ORDER BY t.id`,
        [SUBJECT]
      );
      if (after.length !== GROUPS.length) fail(`Sau gộp còn ${after.length} chủ đề, kỳ vọng ${GROUPS.length}`);
      for (const e of expected) {
        const row = after.find((r) => r.id === e.keep);
        if (!row || row.name !== e.name) fail(`Chủ đề id ${e.keep} chưa đúng tên`);
        if (Number(row.q) !== e.q) fail(`"${e.name}": ${row.q} câu, kỳ vọng ${e.q}`);
        if (Number(row.s) !== e.s) fail(`"${e.name}": ${row.s} lượt luyện, kỳ vọng ${e.s}`);
      }
      const [nullQ] = await conn.query<RowDataPacket[]>(
        `SELECT COUNT(*) n FROM questions WHERE id IN (${qRows.map(() => '?').join(',')}) AND topic_id IS NULL`,
        qRows.map((r) => r.id)
      );
      if (Number(nullQ[0].n) !== 0) fail(`${nullQ[0].n} câu hỏi bị mất chủ đề`);
      const [totQ] = await conn.query<RowDataPacket[]>(
        `SELECT COUNT(*) n FROM questions WHERE id IN (${qRows.map(() => '?').join(',')})`,
        qRows.map((r) => r.id)
      );
      if (Number(totQ[0].n) !== totalQuestions) fail('Số câu hỏi thay đổi bất thường');

      await conn.commit();
      console.log('\n✔ ĐÃ GỘP THÀNH CÔNG. Kết quả:');
      console.table(after.map((r) => ({ id: r.id, chủ_đề: r.name, câu_hỏi: Number(r.q), lượt_luyện: Number(r.s) })));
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
  console.error('✖', err.message || err);
  process.exit(1);
});
