import http from 'http';
import app from '../src/app';
import env from '../src/config/env';
import { pool } from '../src/config/db';

async function runTests() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Cannot get server port');
  const port = address.port;
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log(`\n=== BẮT ĐẦU KIỂM THỬ MODULE LEARNING ANALYTICS ===`);
  console.log(`Server tạm thời lắng nghe tại: ${baseUrl}`);

  try {
    // 1. Đăng nhập lấy token
    console.log('\n1. Đăng nhập lấy access token...');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: env.admin.email,
        password: env.admin.password,
      }),
    });
    const loginData = await loginRes.json();
    const token = loginData.data?.accessToken || loginData.accessToken;
    if (!token) throw new Error(`Đăng nhập thất bại: ${JSON.stringify(loginData)}`);
    console.log('✔ Đăng nhập thành công');

    const authHeaders = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    // 2. GET /api/learning/analytics không có token -> 401
    console.log('\n2. Test GET /api/learning/analytics (không token -> 401)...');
    const resNoAuth = await fetch(`${baseUrl}/api/learning/analytics?subject=TOAN`);
    if (resNoAuth.status !== 401) {
      throw new Error(`Kỳ vọng 401 nhưng nhận ${resNoAuth.status}`);
    }
    console.log('✔ Chặn thành công (401 Unauthorized)');

    // 3. GET /api/learning/analytics thiếu query subject -> 400
    console.log('\n3. Test GET /api/learning/analytics (thiếu query subject -> 400)...');
    const resNoSubject = await fetch(`${baseUrl}/api/learning/analytics`, {
      headers: authHeaders,
    });
    const dataNoSubject = await resNoSubject.json();
    if (resNoSubject.status !== 400) {
      throw new Error(`Kỳ vọng 400 nhưng nhận ${resNoSubject.status}`);
    }
    console.log('✔ Báo lỗi 400 khi thiếu môn học thành công:', dataNoSubject.message);

    // 4. GET /api/learning/analytics môn không tồn tại -> 400
    console.log('\n4. Test GET /api/learning/analytics (môn không tồn tại -> 400)...');
    const resBadSubject = await fetch(`${baseUrl}/api/learning/analytics?subject=KHONG_CO`, {
      headers: authHeaders,
    });
    const dataBadSubject = await resBadSubject.json();
    if (resBadSubject.status !== 400) {
      throw new Error(`Kỳ vọng 400 nhưng nhận ${resBadSubject.status}`);
    }
    console.log('✔ Báo lỗi 400 khi môn không tồn tại thành công:', dataBadSubject.errors?.subject || dataBadSubject.message);

    // 5. GET /api/learning/analytics?subject=TOAN
    console.log('\n5. Test GET /api/learning/analytics?subject=TOAN (hợp lệ)...');
    const resAnalytics = await fetch(`${baseUrl}/api/learning/analytics?subject=TOAN`, {
      headers: authHeaders,
    });
    const dataAnalytics = await resAnalytics.json();
    if (resAnalytics.status !== 200) {
      throw new Error(`Kỳ vọng 200 nhưng nhận ${resAnalytics.status}: ${JSON.stringify(dataAnalytics)}`);
    }
    const analytics = dataAnalytics.data;
    console.log('✔ Phân tích học tập nhận được:', {
      subjectCode: analytics.subjectCode,
      avgAccuracy: analytics.avgAccuracy,
      topicCount: analytics.topicMastery.length,
      weakTopicCount: analytics.weakTopics.length,
      difficultyPerformance: analytics.difficultyPerformance,
    });

    if (analytics.subjectCode !== 'TOAN') {
      throw new Error('subjectCode không khớp!');
    }
    if (!Array.isArray(analytics.difficultyPerformance) || analytics.difficultyPerformance.length !== 3) {
      throw new Error('difficultyPerformance không đủ 3 mức EASY, MEDIUM, HARD');
    }

    // 6. GET /api/learning/weak-topics?subject=TOAN
    console.log('\n6. Test GET /api/learning/weak-topics?subject=TOAN...');
    const resWeak = await fetch(`${baseUrl}/api/learning/weak-topics?subject=TOAN`, {
      headers: authHeaders,
    });
    const dataWeak = await resWeak.json();
    if (resWeak.status !== 200) {
      throw new Error(`Kỳ vọng 200 nhưng nhận ${resWeak.status}: ${JSON.stringify(dataWeak)}`);
    }
    if (!Array.isArray(dataWeak.data)) {
      throw new Error('data của weak-topics không phải là mảng');
    }
    console.log(`✔ GET /api/learning/weak-topics thành công: có ${dataWeak.data.length} chủ đề yếu`);

    // 7. Tạo bài thi thử có gắn topic + làm bài để kiểm tra tính toán chính xác
    console.log('\n7. Kiểm tra tính toán Mastery qua lượt làm bài thực tế...');
    // Lấy đề toán id 1
    const validTopicName = 'Hàm số bậc hai và đồ thị';
    const importPayload = {
      I: Array.from({ length: 12 }, (_, i) => ({
        content: `Câu hỏi phần I kiểm thử ${i + 1}`,
        options: ['A', 'B', 'C', 'D'],
        correct: 0,
        topicName: validTopicName,
        difficulty: 'EASY',
      })),
      II: Array.from({ length: 4 }, (_, i) => ({
        content: `Câu hỏi phần II kiểm thử ${i + 1}`,
        statements: [
          { text: 'Ý a', correct: true },
          { text: 'Ý b', correct: false },
          { text: 'Ý c', correct: true },
          { text: 'Ý d', correct: false },
        ],
        topicName: validTopicName,
        difficulty: 'MEDIUM',
      })),
      III: Array.from({ length: 6 }, (_, i) => ({
        content: `Câu hỏi phần III kiểm thử ${i + 1}`,
        answer: '42',
        topicName: validTopicName,
        difficulty: 'HARD',
      })),
    };

    const importRes = await fetch(`${baseUrl}/api/exams/1/questions/import`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(importPayload),
    });
    if (importRes.status !== 200) {
      throw new Error(`Import câu hỏi thất bại: status ${importRes.status}`);
    }

    // Lấy danh sách câu hỏi của đề 1
    const qRes = await fetch(`${baseUrl}/api/exams/1/questions`, { headers: authHeaders });
    const qData = await qRes.json();
    const parts = qData.data;

    // Nộp bài: trả lời đúng một số câu và sai một số câu
    // Phần I: 12 câu, làm đúng 6 câu -> accuracy 50%
    const answers: Record<string, any> = {};
    parts[0].questions.forEach((q: any, idx: number) => {
      answers[q.id] = idx < 6 ? 'A' : 'B'; // 6 câu đúng (A), 6 câu sai (B)
    });
    // Phần II: làm sai hết
    parts[1].questions.forEach((q: any) => {
      answers[q.id] = { a: false, b: true, c: false, d: true };
    });
    // Phần III: làm sai hết
    parts[2].questions.forEach((q: any) => {
      answers[q.id] = '999';
    });

    const submitRes = await fetch(`${baseUrl}/api/exams/1/submit`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ answers, durationSeconds: 600 }),
    });
    if (submitRes.status !== 200) {
      throw new Error(`Nộp bài thi thất bại: status ${submitRes.status}`);
    }
    console.log('✔ Nộp bài thi thành công');

    // Gọi lại Analytics để kiểm tra tính toán Mastery
    const recheckRes = await fetch(`${baseUrl}/api/learning/analytics?subject=TOAN`, {
      headers: authHeaders,
    });
    const recheckData = await recheckRes.json();
    const finalAnalytics = recheckData.data;
    console.log('\n✔ Kết quả phân tích sau khi nộp bài:');
    console.log('  Môn:', finalAnalytics.subjectCode);
    console.log('  Độ chính xác trung bình:', finalAnalytics.avgAccuracy + '%');
    console.log('  Danh sách Topic Mastery:', finalAnalytics.topicMastery);
    console.log('  Hiệu quả theo độ khó:', finalAnalytics.difficultyPerformance);

    const testedTopic = finalAnalytics.topicMastery.find((t: any) => t.topicName === validTopicName);
    if (!testedTopic) {
      throw new Error(`Không tìm thấy chủ đề "${validTopicName}" trong topicMastery!`);
    }
    console.log(`✔ Chủ đề "${validTopicName}": accuracy = ${testedTopic.accuracy}%, level = ${testedTopic.level} (${testedTopic.levelLabel})`);

    console.log('\n=== TẤT CẢ KIỂM THỬ LEARNING ANALYTICS ĐÃ THÀNH CÔNG! ===\n');
  } finally {
    server.close();
    await pool.end();
  }
}

runTests().catch((err) => {
  console.error('✖ KIỂM THỬ LEARNING ANALYTICS THẤT BẠI:', err);
  process.exit(1);
});
