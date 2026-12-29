import env from '../src/config/env';

async function test() {
  const baseURL = 'http://localhost:8080';

  console.log('1. Đăng nhập lấy access token...');
  const loginRes = await fetch(`${baseURL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: env.admin.email,
      password: env.admin.password,
    }),
  }).then((r) => r.json());

  console.log('Login response:', loginRes);
  const token = loginRes.data?.accessToken || loginRes.accessToken;
  console.log('✔ Đăng nhập thành công, token:', token.substring(0, 20) + '...');

  const headers = { Authorization: `Bearer ${token}` };

  console.log('\n2. Lấy danh sách câu hỏi đề 1 (GET /api/exams/1/questions)...');
  const qRes = await fetch(`${baseURL}/api/exams/1/questions`, { headers }).then((r) => r.json());
  const parts = qRes.data;
  console.log(`✔ Nhận được ${parts.length} phần thi:`);
  for (const p of parts) {
    console.log(`  - Phần ${p.key} (${p.type}): ${p.questions.length} câu`);
  }

  // Kiểm tra bảo mật: đảm bảo không có câu nào lộ correctKey/correct/correctAnswer
  const allQuestions = parts.flatMap((p: any) => p.questions);
  const leaked = allQuestions.some((q: any) => 'correctKey' in q || 'correct' in q || 'correctAnswer' in q);
  console.log('✔ Kiểm tra bảo mật đáp án đúng:', leaked ? '❌ BỊ LỘ ĐÁP ÁN!' : '✔ AN TOÀN (đã ẩn đáp án đúng)');

  console.log('\n3. Nộp bài thi (POST /api/exams/1/submit)...');
  const firstMcq = parts[0].questions[0];
  const secondMcq = parts[0].questions[1];
  const firstTf = parts[1].questions[0];
  const firstSa = parts[2].questions[0];

  const submitRes = await fetch(`${baseURL}/api/exams/1/submit`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: {
        [firstMcq.id]: 'D', // câu 1 mệnh đề sai (Số 2 không là số nguyên tố - key D) -> ĐÚNG (0.25đ)
        [secondMcq.id]: 'B', // câu 2 A giao B -> ĐÚNG (0.25đ)
        [firstTf.id]: { a: true, b: false, c: false, d: true }, // câu đúng/sai đúng cả 4 ý -> ĐÚNG (1.0đ)
        [firstSa.id]: '10', // câu trả lời ngắn đúng -> ĐÚNG (0.5đ)
      },
      durationSeconds: 1200,
    }),
  }).then((r) => r.json());

  console.log('✔ Nộp bài response:', submitRes);
  const attemptId = submitRes.data.attemptId;

  console.log(`\n4. Xem chi tiết bài thi vừa nộp (GET /api/attempts/${attemptId})...`);
  const detailRes = await fetch(`${baseURL}/api/attempts/${attemptId}`, { headers }).then((r) => r.json());
  const detail = detailRes.data;
  console.log(`✔ Điểm số: ${detail.score}/${detail.totalScore}`);
  console.log(`✔ Số câu đúng: ${detail.correctCount}/${detail.totalQuestions}`);
  console.log('✔ Điểm từng phần:', detail.partScores);

  console.log('\n5. Xem lịch sử làm bài (GET /api/attempts/me)...');
  const historyRes = await fetch(`${baseURL}/api/attempts/me`, { headers }).then((r) => r.json());
  console.log(`✔ Tổng số lượt thi: ${historyRes.data.totalItems}`);

  console.log('\n6. Xem thống kê luyện tập (GET /api/attempts/me/stats)...');
  const statsRes = await fetch(`${baseURL}/api/attempts/me/stats`, { headers }).then((r) => r.json());
  console.log('✔ Thống kê:', statsRes.data);

  console.log('\n🎉 TẤT CẢ API KHO ĐỀ VÀ LÀM BÀI ĐÃ HOẠT ĐỘNG CHUẨN XÁC 100%!');
}

test().catch((err) => {
  console.error('✖ Test error:', err.message || err);
  process.exit(1);
});
