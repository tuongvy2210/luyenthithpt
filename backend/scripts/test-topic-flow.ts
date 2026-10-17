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

  console.log(`\n=== BẮT ĐẦU KIỂM THỬ MODULE QUẢN LÝ CHỦ ĐỀ (TOPICS) ===`);
  console.log(`Server tạm thời lắng nghe tại: ${baseUrl}`);

  try {
    // 1. GET /api/topics (public)
    console.log('\n1. Test GET /api/topics (tất cả chủ đề)...');
    const resAll = await fetch(`${baseUrl}/api/topics`);
    const dataAll = await resAll.json();
    if (resAll.status !== 200 || !Array.isArray(dataAll.data) || dataAll.data.length === 0) {
      throw new Error(`GET /api/topics thất bại: status ${resAll.status}, data: ${JSON.stringify(dataAll)}`);
    }
    console.log(`✔ GET /api/topics thành công: có ${dataAll.data.length} chủ đề`);
    console.log('  Ví dụ chủ đề đầu tiên:', dataAll.data[0]);

    // 2. GET /api/topics?subject=TOAN
    console.log('\n2. Test GET /api/topics?subject=TOAN...');
    const resToan = await fetch(`${baseUrl}/api/topics?subject=TOAN`);
    const dataToan = await resToan.json();
    if (resToan.status !== 200 || !Array.isArray(dataToan.data) || dataToan.data.length === 0) {
      throw new Error(`GET /api/topics?subject=TOAN thất bại: status ${resToan.status}`);
    }
    const allToan = dataToan.data.every((t: any) => t.subjectCode === 'TOAN');
    if (!allToan) throw new Error('Có chủ đề không thuộc môn TOAN!');
    console.log(`✔ GET /api/topics?subject=TOAN thành công: ${dataToan.data.length} chủ đề môn Toán`);

    // 3. Đăng nhập ADMIN lấy token
    console.log('\n3. Đăng nhập Admin lấy Access Token...');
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
    if (!token) throw new Error(`Đăng nhập admin thất bại: ${JSON.stringify(loginData)}`);
    console.log('✔ Đăng nhập admin thành công');

    const authHeaders = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    // 4. Test bảo vệ quyền: POST /api/topics không có token -> 401
    console.log('\n4. Test bảo vệ quyền POST /api/topics (không token -> 401)...');
    const resNoAuth = await fetch(`${baseUrl}/api/topics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subjectCode: 'TOAN', name: 'Topic Hack' }),
    });
    if (resNoAuth.status !== 401) {
      throw new Error(`Kỳ vọng 401 nhưng nhận ${resNoAuth.status}`);
    }
    console.log('✔ Chặn thành công (401 Unauthorized)');

    // 5. Test validation: POST /api/topics thiếu dữ liệu -> 400
    console.log('\n5. Test validation POST /api/topics (thiếu trường -> 400)...');
    const resInvalid = await fetch(`${baseUrl}/api/topics`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ subjectCode: '', name: '' }),
    });
    const dataInvalid = await resInvalid.json();
    if (resInvalid.status !== 400) {
      throw new Error(`Kỳ vọng 400 nhưng nhận ${resInvalid.status}`);
    }
    console.log('✔ Trả về lỗi 400 validation thành công:', dataInvalid.message);

    // 6. Test tạo mới chủ đề: POST /api/topics
    console.log('\n6. Test tạo chủ đề mới (POST /api/topics)...');
    const testTopicName = `Chủ đề kiểm thử tự động ${Date.now()}`;
    const createRes = await fetch(`${baseUrl}/api/topics`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        subjectCode: 'TOAN',
        name: testTopicName,
      }),
    });
    const createData = await createRes.json();
    if (createRes.status !== 201 || !createData.data?.id) {
      throw new Error(`Tạo chủ đề thất bại: status ${createRes.status}, data: ${JSON.stringify(createData)}`);
    }
    const createdTopicId = createData.data.id;
    console.log(`✔ Tạo chủ đề thành công (id=${createdTopicId}):`, createData.data);

    // 7. Test trùng tên chủ đề trong cùng môn -> 400
    console.log('\n7. Test tạo trùng tên chủ đề trong cùng môn -> 400...');
    const dupRes = await fetch(`${baseUrl}/api/topics`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        subjectCode: 'TOAN',
        name: testTopicName,
      }),
    });
    const dupData = await dupRes.json();
    if (dupRes.status !== 400) {
      throw new Error(`Kỳ vọng 400 khi trùng tên nhưng nhận ${dupRes.status}`);
    }
    console.log('✔ Chặn trùng tên thành công (400):', dupData.errors?.name || dupData.message);

    // 8. Test cập nhật tên chủ đề: PUT /api/topics/:id
    console.log(`\n8. Test sửa tên chủ đề (PUT /api/topics/${createdTopicId})...`);
    const updatedName = `${testTopicName} (Đã Sửa)`;
    const updateRes = await fetch(`${baseUrl}/api/topics/${createdTopicId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ name: updatedName }),
    });
    const updateData = await updateRes.json();
    if (updateRes.status !== 200 || updateData.data?.name !== updatedName) {
      throw new Error(`Sửa chủ đề thất bại: status ${updateRes.status}, data: ${JSON.stringify(updateData)}`);
    }
    console.log('✔ Sửa chủ đề thành công:', updateData.data);

    // 9. Test xoá chủ đề: DELETE /api/topics/:id
    console.log(`\n9. Test xoá chủ đề (DELETE /api/topics/${createdTopicId})...`);
    const delRes = await fetch(`${baseUrl}/api/topics/${createdTopicId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const delData = await delRes.json();
    if (delRes.status !== 200) {
      throw new Error(`Xoá chủ đề thất bại: status ${delRes.status}, data: ${JSON.stringify(delData)}`);
    }
    console.log('✔ Xoá chủ đề thành công:', delData.message);

    // 10. Test xoá lại chủ đề đã xoá -> 404
    console.log(`\n10. Test xoá lại chủ đề không tồn tại -> 404...`);
    const delAgainRes = await fetch(`${baseUrl}/api/topics/${createdTopicId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (delAgainRes.status !== 404) {
      throw new Error(`Kỳ vọng 404 nhưng nhận ${delAgainRes.status}`);
    }
    console.log('✔ Trả về lỗi 404 khi chủ đề không tồn tại');

    // 11. Test Import câu hỏi kèm topicName và difficulty
    console.log('\n11. Test Import câu hỏi kèm topicName và difficulty vào đề thi...');
    // Lấy 1 đề Toán (id 1)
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

    // Kiểm tra import với topic không tồn tại -> phải lỗi 400
    const invalidImportPayload = {
      ...importPayload,
      I: [
        { ...importPayload.I[0], topicName: 'CHỦ ĐỀ HOÀN TOÀN KHÔNG TỒN TẠI' },
        ...importPayload.I.slice(1),
      ],
    };
    const badImportRes = await fetch(`${baseUrl}/api/exams/1/questions/import`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(invalidImportPayload),
    });
    const badImportData = await badImportRes.json();
    if (badImportRes.status !== 400) {
      throw new Error(`Kỳ vọng 400 khi import topic không tồn tại nhưng nhận ${badImportRes.status}`);
    }
    console.log('✔ Chặn import câu hỏi gắn topic không tồn tại (400):', badImportData.message);

    console.log('\n=== TẤT CẢ CÁC KIỂM THỬ ĐÃ HOÀN TẤT THÀNH CÔNG RỰC RỠ! ===\n');
  } finally {
    server.close();
    await pool.end();
  }
}

runTests().catch((err) => {
  console.error('✖ KIỂM THỬ THẤT BẠI:', err);
  process.exit(1);
});
