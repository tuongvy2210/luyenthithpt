# Hợp đồng API – Đăng nhập / Đăng ký / Đăng xuất / Hồ sơ

Frontend (React) đã code sẵn theo đúng tài liệu này. Backend làm bằng công nghệ nào cũng được (Spring Boot, Node.js...), miễn là **giữ đúng đường dẫn, tên trường JSON và mã HTTP** bên dưới.

## 1. Quy ước chung

- Backend chạy ở `http://localhost:8080`. Frontend gọi qua đường dẫn tương đối `/api/...`, Vite chuyển tiếp sang cổng 8080.
- Gửi/nhận JSON. Tên trường dạng **camelCase**.
- API cần đăng nhập nhận header: `Authorization: Bearer <accessToken>`
- Ngày: `"2008-05-20"` (yyyy-MM-dd). Thời điểm: ISO 8601, ví dụ `"2026-10-08T21:47:54"`.

### Định dạng lỗi (BẮT BUỘC cho mọi lỗi)

```json
{
  "status": 400,
  "message": "Dữ liệu không hợp lệ",
  "errors": { "email": "Email không hợp lệ", "password": "Mật khẩu phải từ 6 đến 64 ký tự" },
  "timestamp": "2026-10-08T14:47:54Z"
}
```

- `message`: frontend hiển thị câu này cho người dùng.
- `errors`: chỉ có khi lỗi kiểm tra dữ liệu (400). Key là tên trường, frontend hiện lỗi dưới ô tương ứng. Các lỗi khác để `null`.
- Thiếu token, token sai, hết hạn hoặc đã đăng xuất → **401**. Khi nhận 401, frontend tự đăng xuất người dùng.

### Đối tượng `User` (trả về ở nhiều API)

```json
{
  "id": 1,
  "email": "a@gmail.com",
  "phone": "0912345678",
  "fullName": "Nguyễn Văn A",
  "avatarUrl": "/uploads/avatars/3f2a....jpg",
  "birthDate": "2008-05-20",
  "gender": "MALE",
  "school": "THPT Lê Quý Đôn",
  "province": "TP. Hồ Chí Minh",
  "targetExam": "THPT",
  "role": "STUDENT",
  "createdAt": "2026-10-08T21:47:54"
}
```

| Trường | Giá trị hợp lệ |
|---|---|
| `gender` | `MALE`, `FEMALE`, `OTHER` hoặc `null` |
| `targetExam` | `THPT`, `DGNL_HCM`, `DGNL_HN`, `DGTD_BK` hoặc `null` |
| `role` | `STUDENT` (mặc định khi đăng ký), `ADMIN` |
| `avatarUrl` | đường dẫn tương đối bắt đầu bằng `/uploads/...`, hoặc `null` |

Trường nào chưa có giá trị thì trả `null`. **Không bao giờ trả về `password`.**

### Đối tượng `AuthResponse` (đăng ký / đăng nhập)

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": { ...User }
}
```

`expiresIn` tính bằng **giây**.

## 2. Danh sách API

### POST `/api/auth/register` – Đăng ký (không cần token)

Request:
```json
{ "fullName": "Nguyễn Văn A", "email": "a@gmail.com", "phone": "0912345678", "password": "123456" }
```

| Trường | Bắt buộc | Kiểm tra |
|---|---|---|
| `fullName` | ✔ | không rỗng, tối đa 100 ký tự |
| `email` | ✔ | đúng định dạng email; lưu dạng chữ thường |
| `phone` | | `null`/rỗng, hoặc khớp `^0[35789][0-9]{8}$` |
| `password` | ✔ | 6–64 ký tự; lưu bằng **bcrypt** |

Response: **201** + `AuthResponse`. Lỗi: **400** dữ liệu sai · **409** `"Email đã được sử dụng"` / `"Số điện thoại đã được sử dụng"`.

### POST `/api/auth/login` – Đăng nhập (không cần token)

Request:
```json
{ "identifier": "a@gmail.com", "password": "123456" }
```

`identifier` là email **hoặc** số điện thoại: có ký tự `@` thì tìm theo email, không có thì tìm theo phone.

Response: **200** + `AuthResponse`. Lỗi: **401** `"Tài khoản hoặc mật khẩu không chính xác"` (sai email hay sai mật khẩu đều trả chung câu này).

### POST `/api/auth/logout` – Đăng xuất (cần token)

Không có body. Backend phải **vô hiệu hoá token đang dùng**: lưu `jti` của token vào bảng `revoked_tokens` cho đến khi token hết hạn. Sau đó gọi bất kỳ API nào bằng token này phải trả **401**.

Response **200**: `{ "message": "Đăng xuất thành công" }`

### GET `/api/auth/me` – Người dùng hiện tại (cần token)

Response: **200** + `User`. Frontend gọi API này mỗi lần mở trang để khôi phục phiên đăng nhập.

### GET `/api/users/me` – Xem hồ sơ (cần token)

Response: **200** + `User` (giống `/api/auth/me`).

### PUT `/api/users/me` – Cập nhật hồ sơ (cần token)

Request (gửi đủ các trường, trường bỏ trống gửi `null` hoặc `""`):
```json
{
  "fullName": "Trần Thị B",
  "phone": "0912345678",
  "birthDate": "2008-05-20",
  "gender": "FEMALE",
  "school": "THPT Lê Quý Đôn",
  "province": "TP. Hồ Chí Minh",
  "targetExam": "DGNL_HCM"
}
```

Kiểm tra: `fullName` bắt buộc; `phone` như lúc đăng ký; `birthDate` phải là ngày trong quá khứ; `school` tối đa 150 ký tự; `province` tối đa 100 ký tự; `gender`, `grade`, `targetExam` theo bảng giá trị ở trên. Chuỗi rỗng `""` lưu thành `null`. **Không cho đổi email.**

Response: **200** + `User` mới. Lỗi: **400** · **409** `"Số điện thoại đã được sử dụng"` (trùng với người khác).

### PUT `/api/users/me/password` – Đổi mật khẩu (cần token)

Request:
```json
{ "currentPassword": "123456", "newPassword": "abcdef" }
```

Response **200**: `{ "message": "Đổi mật khẩu thành công" }`
Lỗi **400**: `"Mật khẩu hiện tại không chính xác"` · `"Mật khẩu mới phải khác mật khẩu hiện tại"` · `newPassword` không đủ 6–64 ký tự.

### POST `/api/users/me/avatar` – Upload ảnh đại diện (cần token)

`multipart/form-data`, field tên **`file`**.

- Chỉ nhận `image/jpeg`, `image/png`, `image/webp`; tối đa **2MB**.
- Lưu file với tên ngẫu nhiên (UUID) và xoá ảnh cũ.
- Phục vụ ảnh công khai (không cần token) tại `GET /uploads/avatars/<tên-file>`.

Response: **200** + `User` (đã có `avatarUrl` mới). Lỗi: **400** sai loại ảnh / không có file · **413** `"Ảnh tối đa 2MB"`.

## 3. JWT (bắt buộc để FastAPI dùng chung token)

- Thuật toán **HS256**. Secret là chuỗi **Base64**, lấy từ biến môi trường `JWT_SECRET`. Khi ký phải **giải mã Base64** ra byte rồi mới dùng làm khoá (Node.js: `Buffer.from(secret, 'base64')`).
- Thời hạn: 1 ngày.
- Payload bắt buộc:

```json
{
  "jti": "uuid-ngẫu-nhiên",
  "sub": "1",
  "email": "a@gmail.com",
  "role": "STUDENT",
  "iat": 1760000000,
  "exp": 1760086400
}
```

`sub` là id người dùng, kiểu **chuỗi**.

## 4. CORS và cơ sở dữ liệu

- CORS cho phép origin `http://localhost:5173`, các method GET/POST/PUT/PATCH/DELETE/OPTIONS và header `Authorization`.
- Database MySQL `nhom05_thpt_ai`, bảng tối thiểu:
  - `users`: id, email (unique), phone (unique, null được), password (bcrypt), full_name, avatar_url, birth_date, gender, school, province, target_exam, role, created_at, updated_at
  - `revoked_tokens`: jti (khoá chính), expires_at

## 5. Cách kiểm tra nhanh

1. Đăng ký → nhận 201 và `accessToken`.
2. Gọi `GET /api/auth/me` kèm token → 200.
3. Gọi `POST /api/auth/logout` → 200.
4. Gọi lại `GET /api/auth/me` bằng token cũ → **401**.

Chạy frontend (`cd frontend && npm run dev`) và thử trực tiếp trên giao diện ở `http://localhost:5173`.

---

# Kho đề thi (đề xuất từ FE – BE xem và góp ý)

Cả 3 API này **công khai** (không cần token) để khách chưa đăng nhập vẫn xem được kho đề.

## Đối tượng `Subject` (môn học)

```json
{ "code": "TOAN", "name": "Toán", "examCount": 320, "hot": true }
```

`code` là mã dùng để lọc, ví dụ: `TOAN`, `ANH`, `LY`, `HOA`, `SINH`, `VAN`, `SU`, `DIA`. Đây không phải danh sách cố định —
admin có thể thêm/sửa/xoá môn học trong trang quản trị (xem 3 API bên dưới), nên FE luôn load danh sách môn qua `GET /api/subjects`
thay vì hardcode.

## Đối tượng `ExamSummary` (một đề trong danh sách)

```json
{
  "id": 101,
  "title": "Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề 01",
  "subjectCode": "TOAN",
  "subjectName": "Toán",
  "examType": "THPT",
  "questionCount": 50,
  "durationMinutes": 90,
  "attemptCount": 1520,
  "createdAt": "2026-09-01T08:00:00"
}
```

| Trường | Giá trị hợp lệ |
|---|---|
| `examType` | `THPT`, `DGNL_HCM`, `DGNL_HN`, `DGTD_BK` (giống `targetExam` ở hồ sơ) |

## GET `/api/subjects` – Danh sách môn

Response **200**: mảng `Subject`.

## POST `/api/subjects` – Tạo môn học mới (ADMIN)

Request:
```json
{ "code": "GDCD", "name": "Giáo dục kinh tế & pháp luật", "hot": false }
```
`code`: chữ in hoa + số, 2-10 ký tự, không trùng môn đã có → lỗi **400** nếu sai định dạng hoặc trùng.
Response **201**: `Subject` vừa tạo (`examCount: 0`).

## PUT `/api/subjects/{code}` – Sửa môn học (ADMIN)

Request: `{ "name": "...", "hot": true }` (đều optional, không cho sửa `code`).
Response **200**: `Subject` sau khi cập nhật. Đổi `name` thì nên cập nhật luôn `subjectName` ở tất cả đề thi thuộc môn đó.

## DELETE `/api/subjects/{code}` – Xoá môn học (ADMIN)

Response **200**: `{ "message": "Đã xoá môn học" }`.
Lỗi **400** nếu môn vẫn còn đề thi (`"Không thể xoá: còn N đề thi thuộc môn này"`) — phải xoá hết đề thuộc môn đó trước.
Lỗi **404** nếu `code` không tồn tại.

## GET `/api/exams` – Danh sách đề (có lọc, tìm kiếm, phân trang)

Query (tất cả tuỳ chọn):

| Tham số | Ý nghĩa | Mặc định |
|---|---|---|
| `subject` | mã môn, vd `TOAN` | tất cả |
| `examType` | `THPT`, `DGNL_HCM`... | tất cả |
| `keyword` | tìm theo tên đề | không lọc |
| `page` | trang, bắt đầu từ **0** | 0 |
| `size` | số đề mỗi trang | 12 |

Response **200**:
```json
{
  "items": [ { ...ExamSummary } ],
  "page": 0,
  "size": 12,
  "totalItems": 87,
  "totalPages": 8
}
```

Đề mới nhất xếp trước. Không có kết quả thì trả `items: []` (vẫn là 200, không phải 404).
API này **chỉ trả đề đang công khai** (`isPublished: true`); đề bị ẩn không xuất hiện, và `GET /api/exams/{id}`,
`GET /api/exams/{id}/questions`, `POST /api/exams/{id}/submit` với đề ẩn đều trả **404** cho học sinh.
Mỗi `ExamSummary` có thêm trường `"isPublished": true | false`.

## GET `/api/exams/{id}` – Chi tiết một đề

Response **200**: `ExamSummary` kèm thêm:
```json
{ "...": "các trường của ExamSummary", "description": "Đề gồm 50 câu trắc nghiệm...", "totalScore": 10 }
```
Lỗi **404** `"Không tìm thấy đề thi"` nếu id không tồn tại. Chưa trả câu hỏi ở API này; câu hỏi sẽ có API riêng khi làm trang làm bài.


---

# Làm bài thi (đề xuất từ FE – BE xem và góp ý)

Tất cả API dưới đây **cần đăng nhập** (có `Authorization: Bearer`).

Đề thi gồm **3 phần theo đúng cấu trúc đề minh hoạ của Bộ GD&ĐT** (định dạng thi tốt nghiệp THPT từ 2025), tổng **10 điểm**, không phải trắc nghiệm 4 đáp án đơn thuần:

| Phần | Dạng câu | Số câu (mặc định) | Điểm |
|---|---|---|---|
| I | Trắc nghiệm nhiều phương án lựa chọn (4 phương án, chọn 1) | 12 | 0,25đ/câu → 3đ |
| II | Trắc nghiệm đúng/sai (mỗi câu có 4 ý a, b, c, d) | 4 | theo số ý đúng → tối đa 4đ |
| III | Trắc nghiệm trả lời ngắn (điền đáp án số) | 6 | Toán 0,5đ/câu → 3đ; môn khác 0,25đ/câu |

**Cách chấm Phần II** (áp dụng cho từng câu, tối đa 1 điểm/câu):

| Số ý đúng trong 1 câu | Điểm |
|---|---|
| 1 ý | 0,1đ |
| 2 ý | 0,25đ |
| 3 ý | 0,5đ |
| 4 ý (đúng hết) | 1đ |

## Đối tượng câu hỏi theo từng loại

```json
// MCQ (Phần I)
{ "id": 1001, "part": "I", "order": 1, "type": "MCQ", "content": "...",
  "options": [ { "key": "A", "text": "..." }, { "key": "B", "text": "..." }, { "key": "C", "text": "..." }, { "key": "D", "text": "..." } ] }

// TRUE_FALSE (Phần II)
{ "id": 1013, "part": "II", "order": 1, "type": "TRUE_FALSE", "content": "...",
  "statements": [ { "key": "a", "text": "..." }, { "key": "b", "text": "..." }, { "key": "c", "text": "..." }, { "key": "d", "text": "..." } ] }

// SHORT_ANSWER (Phần III)
{ "id": 1017, "part": "III", "order": 1, "type": "SHORT_ANSWER", "content": "..." }
```

Không câu nào kèm đáp án đúng ở bước lấy đề (tránh lộ đáp án qua DevTools lúc đang làm bài).

## GET `/api/exams/{id}/questions` – Lấy đề bài để làm

Response **200**:
```json
[
  {
    "key": "I",
    "label": "Phần I. Câu trắc nghiệm nhiều phương án lựa chọn",
    "instruction": "Mỗi câu hỏi thí sinh chỉ chọn một phương án.",
    "type": "MCQ",
    "pointsPerQuestion": 0.25,
    "questions": [ { "...": "xem đối tượng MCQ ở trên" } ]
  },
  {
    "key": "II",
    "label": "Phần II. Câu trắc nghiệm đúng sai",
    "instruction": "Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.",
    "type": "TRUE_FALSE",
    "maxPointsPerQuestion": 1,
    "questions": [ { "...": "xem đối tượng TRUE_FALSE ở trên" } ]
  },
  {
    "key": "III",
    "label": "Phần III. Câu trắc nghiệm trả lời ngắn",
    "instruction": "Thí sinh điền đáp án là một số vào ô trả lời.",
    "type": "SHORT_ANSWER",
    "pointsPerQuestion": 0.5,
    "questions": [ { "...": "xem đối tượng SHORT_ANSWER ở trên" } ]
  }
]
```

Lỗi **404** `"Không tìm thấy đề thi"`.

## POST `/api/exams/{id}/submit` – Nộp bài

Request:
```json
{
  "answers": {
    "1001": "D",
    "1013": { "a": true, "b": false, "c": false, "d": true },
    "1017": "10"
  },
  "durationSeconds": 2715
}
```

`answers` là map `questionId -> giá trị trả lời`, kiểu giá trị tuỳ loại câu:
- `MCQ`: chuỗi `"A"` / `"B"` / `"C"` / `"D"`.
- `TRUE_FALSE`: object 4 khoá `a/b/c/d`, giá trị `true` (Đúng) / `false` (Sai). Ý nào chưa chọn thì không có khoá đó.
- `SHORT_ANSWER`: chuỗi (dạng số, ví dụ `"10"` hoặc `"3.5"`).

Câu chưa trả lời thì không có trong map. `durationSeconds` là thời gian thực tế đã làm, FE tự tính.

Response **200**:
```json
{ "attemptId": 501, "score": 8.5, "totalScore": 10 }
```

Backend tự chấm điểm dựa trên đáp án đúng lưu phía server theo đúng bảng điểm ở trên, **không tin dữ liệu đáp án đúng gửi từ client**. Chỉ nộp được 1 lần cho mỗi lượt làm (gọi lại cùng attempt phải báo lỗi, không chấm lại).

## GET `/api/attempts/{attemptId}` – Xem lại kết quả chi tiết

Dùng cho trang kết quả, kể cả khi người dùng tải lại trang (F5) nên phải đọc được từ server, không chỉ dựa vào state điều hướng.

Response **200**:
```json
{
  "attemptId": 501,
  "examId": 101,
  "examTitle": "Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề 01",
  "score": 8.5,
  "totalScore": 10,
  "correctCount": 17,
  "totalQuestions": 22,
  "durationSeconds": 2715,
  "submittedAt": "2026-10-09T08:30:00",
  "partScores": [
    { "key": "I", "label": "Phần I. Câu trắc nghiệm nhiều phương án lựa chọn", "earned": 2.5, "max": 3 },
    { "key": "II", "label": "Phần II. Câu trắc nghiệm đúng sai", "earned": 3, "max": 4 },
    { "key": "III", "label": "Phần III. Câu trắc nghiệm trả lời ngắn", "earned": 3, "max": 3 }
  ],
  "parts": [
    {
      "key": "I", "label": "...", "type": "MCQ",
      "questions": [
        { "id": 1001, "order": 1, "content": "...", "options": [...],
          "correctKey": "D", "selected": "D", "isCorrect": true, "earnedPoints": 0.25, "maxPoints": 0.25 }
      ]
    },
    {
      "key": "II", "label": "...", "type": "TRUE_FALSE",
      "questions": [
        { "id": 1013, "order": 1, "content": "...", "statements": [...],
          "correct": { "a": true, "b": false, "c": false, "d": true },
          "selected": { "a": true, "b": false, "c": true, "d": true },
          "correctCount": 3, "earnedPoints": 0.5, "maxPoints": 1 }
      ]
    },
    {
      "key": "III", "label": "...", "type": "SHORT_ANSWER",
      "questions": [
        { "id": 1017, "order": 1, "content": "...",
          "correctAnswer": "10", "selected": "10", "isCorrect": true, "earnedPoints": 0.5, "maxPoints": 0.5 }
      ]
    }
  ]
}
```

Chỉ chủ của lượt làm (hoặc admin) mới xem được; người khác gọi `attemptId` không phải của mình → **403**.
Lỗi **404** `"Không tìm thấy kết quả bài làm"` nếu `attemptId` không tồn tại.

## GET `/api/attempts/me` – Lịch sử làm bài của tôi

Dùng cho trang "Quản lý luyện tập". Yêu cầu đăng nhập, chỉ trả về lượt làm của chính người gọi, mới nhất trước.

Query params: `subject` (mã môn, optional), `page` (mặc định 0), `size` (mặc định 10).

Response **200**:
```json
{
  "items": [
    {
      "attemptId": 501,
      "examId": 101,
      "examTitle": "Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề 01",
      "subjectCode": "TOAN",
      "subjectName": "Toán",
      "examType": "THPT",
      "score": 8.5,
      "totalScore": 10,
      "correctCount": 17,
      "totalQuestions": 22,
      "durationSeconds": 2715,
      "submittedAt": "2026-10-09T08:30:00"
    }
  ],
  "page": 0,
  "size": 10,
  "totalItems": 23,
  "totalPages": 3
}
```

Mỗi phần tử là bản tóm tắt (không kèm `parts`/đáp án chi tiết) — xem chi tiết từng lượt thì gọi tiếp `GET /api/attempts/{attemptId}`.
`avgPercent`/`bestPercent` ở API thống kê bên dưới cũng tính từ cùng nguồn dữ liệu này.

## GET `/api/attempts/me/stats` – Thống kê luyện tập tổng quan

Dùng cho các thẻ số liệu đầu trang "Quản lý luyện tập". Yêu cầu đăng nhập.

Response **200**:
```json
{
  "totalAttempts": 23,
  "avgPercent": 72,
  "bestPercent": 95,
  "bySubject": [
    { "subjectCode": "TOAN", "subjectName": "Toán", "count": 10 },
    { "subjectCode": "ANH", "subjectName": "Anh văn", "count": 7 }
  ]
}
```

- `avgPercent`/`bestPercent`: phần trăm điểm (`score/totalScore`) trung bình và cao nhất, làm tròn số nguyên.
- `bySubject`: sắp xếp giảm dần theo `count`, FE lấy phần tử đầu làm "Môn luyện nhiều nhất".
- Chưa làm bài nào thì trả về `{ "totalAttempts": 0, "avgPercent": 0, "bestPercent": 0, "bySubject": [] }`.

# Quản trị đề thi (BE đã làm xong – FE đang dùng API thật)

Trang "Quản lý đề thi" trong khu vực `/admin` (chỉ role `ADMIN` vào được). Các API bên dưới **BE đã
triển khai và FE đã chuyển sang dùng thật**, không còn mock nữa. Quản lý người dùng (danh sách, tạo,
sửa, khoá/mở khoá, xoá) cũng đã dùng `GET/POST/PUT /api/users`, `PATCH /api/users/{id}/status`,
`DELETE /api/users/{id}` có sẵn.

## GET `/api/admin/stats` – Số liệu tổng quan cho Dashboard admin

Response **200**:
```json
{
  "totalExams": 96,
  "totalAttempts": 125000,
  "bySubject": [
    { "code": "TOAN", "name": "Toán", "count": 12 },
    { "code": "ANH", "name": "Anh văn", "count": 12 }
  ]
}
```

## POST `/api/exams` – Tạo đề thi mới (ADMIN)

Request:
```json
{
  "title": "Đề thi thử tốt nghiệp THPT 2026 môn Vật lý - Đề 13",
  "subjectCode": "LY",
  "examType": "THPT",
  "durationMinutes": 50,
  "description": "Mô tả ngắn về đề thi"
}
```
`durationMinutes` bỏ trống thì lấy theo chuẩn thi THPT 2025: Toán 90 phút, môn khác 50 phút (đề ĐGNL/ĐGTD: 90 phút).

Response **201**: trả về `ExamSummary` (xem định nghĩa ở phần "Kho đề thi") của đề vừa tạo.

## PUT `/api/exams/{id}` – Sửa thông tin đề thi (ADMIN)

Request: giống `POST /api/exams`, các field đều optional (chỉ gửi field muốn đổi).
Có thể gửi thêm `"isPublished": false` để ẩn đề (hoặc `true` để công khai lại).
Response **200**: `ExamSummary` sau khi cập nhật (lấy được cả khi đề đang ẩn).

## GET `/api/exams/admin` – Danh sách đề cho admin, gồm cả đề đang ẩn (ADMIN)

Query giống `GET /api/exams`, thêm `status` (tuỳ chọn): `published` = chỉ đề công khai, `hidden` = chỉ đề đang ẩn,
bỏ trống = tất cả. Response **200**: giống `GET /api/exams`.

## GET `/api/exams/{id}/admin` – Chi tiết đề cho admin, bất kể trạng thái (ADMIN)

Response **200**: giống `GET /api/exams/{id}`. Lỗi **404** nếu `id` không tồn tại.

## PATCH `/api/exams/{id}/visibility` – Ẩn / công khai đề thi (ADMIN)

Request:
```json
{ "isPublished": false }
```
`isPublished` bắt buộc, phải là `true`/`false` (kiểu boolean). Response **200**: `ExamSummary` sau khi đổi,
message `"Đã ẩn đề thi"` hoặc `"Đã công khai đề thi"`. Lỗi **400** nếu thiếu/sai kiểu, **404** nếu không có đề.
Ẩn đề không xoá câu hỏi hay lịch sử làm bài; học sinh chỉ không thấy và không làm được đề đó nữa.

## DELETE `/api/exams/{id}` – Xoá đề thi (ADMIN)

Response **200**: `{ "message": "Đã xoá đề thi" }`. Lỗi **404** nếu `id` không tồn tại.

Lưu ý: 3 API tạo/sửa/xoá ở trên chỉ đổi **thông tin đề** (tiêu đề, môn, lớp, loại đề, thời lượng, mô tả).
Soạn/sửa nội dung từng câu hỏi bên trong đề dùng API riêng bên dưới.

## POST `/api/exams/{id}/questions/import` – Nhập/thay toàn bộ câu hỏi của 1 đề (ADMIN)

FE cho admin tải lên 1 file Excel (mẫu 3 sheet `PhanI_TracNghiem`/`PhanII_DungSai`/`PhanIII_TraLoiNgan`),
tự parse ở trình duyệt rồi gửi JSON đã parse sẵn lên — **không gửi file** (không phải `multipart/form-data`).

Request:
```json
{
  "I": [ { "content": "...", "options": ["...", "...", "...", "..."], "correct": 2, "topicName": "Hàm số", "difficulty": "EASY" } ],
  "II": [ { "content": "...", "statements": [ { "text": "...", "correct": true }, ... ], "topicName": "Mũ - Logarit", "difficulty": "MEDIUM" } ],
  "III": [ { "content": "...", "answer": "10", "topicName": "Hàm số", "difficulty": "HARD" } ]
}
```

- Phần I: `options` mảng 4 chuỗi (ứng với A/B/C/D theo thứ tự), `correct` là **số thứ tự đáp án đúng** (0=A, 1=B, 2=C, 3=D).
- Phần II: `statements` mảng 4 object `{ text, correct }` ứng với ý a/b/c/d theo thứ tự, `correct` là boolean (Đúng/Sai).
- Phần III: `answer` là chuỗi đáp án.
- Gọi lại API này sẽ **thay thế toàn bộ** câu hỏi cũ của đề bằng bộ câu hỏi mới gửi lên (không phải thêm nối tiếp).
- `topicName`/`difficulty` (`EASY`/`MEDIUM`/`HARD`): **mới thêm, BE hiện chưa lưu 2 trường này** — xem phần "Quản lý chủ đề" bên dưới để biết lý do và việc cần làm.

Response **200**: `{ "message": "Nhập câu hỏi thành công" }`. Số câu mỗi phần **linh hoạt** (không còn bắt buộc 12/4/6): mỗi phần có thể trống (vd. Tiếng Anh chỉ có Phần I; Sử/Địa/GDCD không có Phần III), tối đa 60 câu Phần I, 20 câu Phần II, 20 câu Phần III, và đề cần ít nhất 1 câu. Sau khi nhập, `question_count` và `total_score` của đề được cập nhật = tổng điểm các câu (mặc định Phần I 0,25đ, Phần II 1đ, Phần III 0,5đ với Toán và 0,25đ với môn khác; Toán 12/4/6 → 10đ, Lý/Hóa 18/4/6 → 10đ, 40 câu MCQ → 10đ, 24 MCQ + 4 đúng/sai → 10đ). Lỗi **400** nếu vượt giới hạn, đề rỗng, hoặc thiếu nội dung/đáp án ở câu nào đó.

---

# Quản lý chủ đề (đề xuất từ FE – nền tảng bắt buộc cho phần AI, ưu tiên cao)

Theo tài liệu `Dac_ta_yeu_cau_AI_he_thong_ho_tro_hoc_tap_THPT.md` ở gốc repo, toàn bộ phần AI (Topic
Mastery, phát hiện điểm yếu, Recommendation Engine, Learning Path...) đều cần biết **mỗi câu hỏi thuộc
chủ đề nào và độ khó bao nhiêu**, không chỉ biết thuộc môn nào. Hiện bảng `questions` chưa có 2 trường
này, và chưa có khái niệm "chủ đề" trong DB — đây là việc cần làm trước khi bắt đầu bất kỳ phần
Analytics/AI nào.

FE đã dựng sẵn giao diện "Quản lý chủ đề" (`/admin/topics`) chạy tạm trên dữ liệu mẫu (biến JS trong
trình duyệt, mất khi tải lại trang) để demo và làm cơ sở thiết kế API. Cần BE làm:

## 1. Bảng `topics` (mới)

Tối thiểu: `id`, `subject_code` (khoá ngoại tới `subjects.code`), `name`, `created_at`. Một môn có nhiều
chủ đề; tên chủ đề không trùng trong cùng 1 môn.

## 2. Thêm cột vào bảng `questions` (đã có)

- `topic_id` (khoá ngoại tới `topics.id`, có thể `NULL` cho câu hỏi cũ chưa gắn chủ đề).
- `difficulty` ENUM(`EASY`, `MEDIUM`, `HARD`), có thể `NULL` cho câu hỏi cũ.

## Đối tượng `Topic`

```json
{ "id": 1, "subjectCode": "TOAN", "name": "Hàm số" }
```

## GET `/api/topics?subject=TOAN` – Danh sách chủ đề theo môn (công khai)

Query `subject` optional (không truyền thì trả hết chủ đề mọi môn). Response **200**: mảng `Topic`.

## POST `/api/topics` – Tạo chủ đề mới (ADMIN)

Request: `{ "subjectCode": "TOAN", "name": "Mũ - Logarit" }`. Lỗi **400** nếu thiếu `name`/`subjectCode`
hoặc trùng tên chủ đề trong cùng môn.
Response **201**: `Topic` vừa tạo.

## PUT `/api/topics/{id}` – Sửa tên chủ đề (ADMIN)

Request: `{ "name": "..." }` (không cho sửa `subjectCode` — xoá tạo lại nếu gắn nhầm môn).
Response **200**: `Topic` sau khi cập nhật.

## DELETE `/api/topics/{id}` – Xoá chủ đề (ADMIN)

Response **200**: `{ "message": "Đã xoá chủ đề" }`. Nên chặn xoá nếu đang có câu hỏi gắn `topic_id` này
(giống cách `DELETE /api/subjects/{code}` đang chặn xoá môn còn đề thi), trả lỗi **400** kèm số câu hỏi
liên quan.

## Cập nhật `POST /api/exams/{id}/questions/import`

Mỗi câu trong `I`/`II`/`III` đã có thêm `topicName` (chuỗi, tên chủ đề) và `difficulty`
(`EASY`/`MEDIUM`/`HARD`) — xem ví dụ request ở mục import phía trên. BE cần: tra `topicName` ra
`topic_id` theo đúng `subject_code` của đề (nếu không khớp chủ đề nào → lỗi **400**, không tự tạo chủ đề
mới), rồi lưu `topic_id` + `difficulty` vào từng dòng `questions`.

## Gợi ý thêm (không gấp, nhưng nên biết trước)

Để tính `Average Response Time` theo chủ đề (mục 6 trong đặc tả AI), bảng `attempt_answers` nên có thêm
cột thời gian trả lời **theo từng câu**, vì hiện chỉ có `duration_seconds` tổng của cả lượt làm bài
(bảng `exam_attempts`), không đủ chi tiết để tính theo chủ đề.

---

# Learning Analytics (đề xuất từ FE – làm sau khi xong "Quản lý chủ đề" ở trên)

Đây là 2 API đúng tên gợi ý ở mục 14 của đặc tả AI, thuộc Phase 3 trong lộ trình (mục 17). **Phụ thuộc
hoàn toàn vào phần "Quản lý chủ đề"** ở trên — chỉ làm được sau khi `questions` đã có `topic_id` và có
đủ dữ liệu `attempt_answers` gắn với câu hỏi đã phân loại chủ đề.

Công thức tính **không dùng ML**, chỉ là rule-based tầng 1 theo đúng mục 8 của đặc tả:

```
accuracy(chủ đề) = số câu trả lời đúng thuộc chủ đề / tổng số câu đã làm thuộc chủ đề  × 100
mastery < 50%        → level = WEAK,        levelLabel = "Ưu tiên cao"
50% ≤ mastery < 70%  → level = DEVELOPING,  levelLabel = "Cần củng cố"
mastery ≥ 70%        → level = STRONG,      levelLabel = "Duy trì"
```

Gợi ý truy vấn: `GROUP BY topic_id` trên bảng `attempt_answers JOIN questions` (lọc theo `user_id` và
`subject_code` của đề), tính `AVG(is_correct) * 100`.

FE đã dựng sẵn trang "Phân tích học tập" (`/analytics`, cần đăng nhập) chạy trên dữ liệu mẫu để demo
giao diện trong lúc chờ API thật.

## Đối tượng `TopicMastery`

```json
{ "topicId": 2, "topicName": "Mũ - Logarit", "accuracy": 37, "level": "WEAK", "levelLabel": "Ưu tiên cao" }
```

## GET `/api/learning/analytics?subject=TOAN` – Phân tích năng lực theo môn (cần đăng nhập)

Chỉ tính trên dữ liệu làm bài của chính người gọi (giống cách `/api/attempts/me` đang làm). Query
`subject` bắt buộc.

Response **200**:
```json
{
  "subjectCode": "TOAN",
  "avgAccuracy": 58,
  "topicMastery": [ { "...": "mảng TopicMastery, sắp xếp tăng dần theo accuracy" } ],
  "difficultyPerformance": [
    { "difficulty": "EASY", "label": "Dễ", "accuracy": 82 },
    { "difficulty": "MEDIUM", "label": "Trung bình", "accuracy": 55 },
    { "difficulty": "HARD", "label": "Khó", "accuracy": 30 }
  ],
  "weakTopics": [ { "...": "subset của topicMastery, chỉ gồm level=WEAK" } ]
}
```

Chủ đề chưa có lượt làm bài nào thì bỏ qua (không trả `accuracy: 0` gây hiểu nhầm là yếu — đơn giản là
chưa đủ dữ liệu để đánh giá).

## GET `/api/learning/weak-topics?subject=TOAN` – Danh sách chủ đề yếu (cần đăng nhập)

Bản rút gọn của `weakTopics` ở trên, dùng cho widget nhỏ không cần tải cả phân tích đầy đủ.

Response **200**: mảng `TopicMastery` (chỉ `level: "WEAK"`), sắp xếp tăng dần theo `accuracy`
(yếu nhất lên đầu).

---

> **Cập nhật:** đã bỏ hoàn toàn khối lớp (`grade`) khỏi API: không còn trường `grade` ở đề thi, lọc đề (`?grade=`), đăng ký và hồ sơ người dùng. Cột `users.grade` / `pending_users.grade` (nếu còn trong DB cũ) không còn được code sử dụng.

# Recommendation Engine (rule-based)

Cần đăng nhập. Tính từ lịch sử trả lời thật của người dùng, không cần thêm bảng hay trường hồ sơ.

## `GET /api/learning/recommendations?subject=TOAN`

Trả về mảng khuyến nghị cho **mọi chủ đề có ít nhất một câu hỏi của môn** (bỏ qua chủ đề trống vì không luyện được), sắp xếp `priorityScore` giảm dần:

```json
{
  "topicId": 3, "topicName": "Hàm số bậc hai và đồ thị",
  "priorityScore": 66,
  "recommendationType": "REVIEW_THEORY",
  "recommendationLabel": "Ôn lại kiến thức nền",
  "accuracy": 27, "mastery": 18, "totalAnswered": 22,
  "suggestedQuestions": 20, "availableQuestions": 34, "suggestedDifficulty": "EASY",
  "reasons": ["Mức thành thạo mới đạt 27%, thấp hơn ngưỡng 50%."]
}
```

- `availableQuestions`: số câu có nội dung khác nhau chủ đề đang có. `suggestedQuestions` (20/15/10 theo loại khuyến nghị) không vượt quá số này.
- `recommendationType`: `REVIEW_THEORY` (<50%), `PRACTICE` (50–70%), `CHALLENGE` (≥70%), `EXPLORE` (chưa làm câu nào, `accuracy: null`).
- `mastery` (%): khả năng đã nắm chủ đề = trung bình của **BKT** (Bayesian Knowledge Tracing, `backend/src/ai/bkt.ts`) và tỉ lệ đúng thô, `null` nếu chưa làm câu nào; dưới 5 câu thì tối đa 90. Tham số BKT cố định: ban đầu 30%, học thêm 15%/lần, đoán mò theo dạng câu (trắc nghiệm 25%, Đúng/Sai 10%, trả lời ngắn 5%) và chỉnh theo độ khó, sơ suất 5/10/20% theo Dễ/TB/Khó; câu làm lại tính 1/2; quên dần về mức ban đầu với chu kỳ bán rã 30 ngày. `accuracy` vẫn là tỉ lệ đúng thô.
- `priorityScore` (0–100) = 0.55·(100−mastery) + 0.15·thời gian chưa ôn (tối đa 14 ngày) + 0.15·xu hướng 10 câu gần nhất + 0.15·khoảng cách ở các câu khó. `recommendationType` theo mastery: < 50 ôn nền, 50–70 luyện tập, ≥ 70 thử thách (dưới 5 câu thì tối đa là luyện tập). Chủ đề chưa làm có điểm cố định 45.

## `POST /api/learning/generate-plan`

Cần đăng nhập. Giới hạn 20 lần / 15 phút / IP (vì có thể gọi LLM).

Body (chỉ `subject` bắt buộc):

```json
{ "subject": "TOAN", "days": 14, "minutesPerDay": 60, "examDate": "2027-06-25", "targetScore": 8, "note": "tuần này bận thứ 4", "refresh": false }
```

| Trường | Ràng buộc |
|---|---|
| `days` | 3–30, mặc định 7. Không vượt quá số ngày còn lại đến `examDate`. |
| `minutesPerDay` | 15–300 phút. Quy đổi khoảng 2 phút/câu để giới hạn số câu mỗi ngày. |
| `examDate` | `YYYY-MM-DD`, phải sau hôm nay. |
| `targetScore` | 0–10. |
| `note` | ≤ 300 ký tự, chỉ là mong muốn về lịch học. |
| `refresh` | `true` để bỏ qua bộ nhớ đệm, yêu cầu AI sắp xếp lại. |
| `nextPhase` | `true` để tạo **chặng tiếp theo** của lộ trình gần nhất; dùng lại `examDate` của chặng trước (bỏ qua `examDate` gửi lên). |

Trả về:

```json
{
  "id": 42, "createdAt": "2026-12-03T08:15:00.000Z",
  "options": { "days": 14, "minutesPerDay": 60, "examDate": "2027-06-25", "targetScore": 8, "note": "tuần này bận thứ 4" },
  "phase": { "number": 1, "estimatedTotal": 15, "startDate": "2026-12-03", "endDate": "2026-12-16", "daysUntilExam": 204, "isFinal": false },
  "doneDays": [],
  "subjectCode": "TOAN", "totalDays": 14, "source": "AI",
  "summary": "…", "tips": ["…"], "notice": null,
  "days": [{ "day": 1, "topicId": 3, "topicName": "…", "activity": "…", "questionCount": 15, "difficulty": "EASY", "reason": "…" }]
}
```

- `source = "AI"`: LLM (OpenAI, mặc định `gpt-5-mini`, dùng Structured Outputs để buộc trả JSON đúng cấu trúc) sắp xếp lộ trình từ đúng số liệu của Recommendation Engine (điểm ưu tiên, mức nắm chủ đề BKT). Backend kiểm tra chặt kết quả: đủ số ngày, đánh số liên tục, `topicId` phải tồn tại, số câu 1–40 (và theo `minutesPerDay`), độ khó hợp lệ; tên chủ đề luôn lấy từ CSDL. Lộ trình AI được lưu đệm trong bộ nhớ (mặc định 6 giờ) theo học sinh + môn + số liệu + yêu cầu.
- `source = "RULE_BASED"`: không cấu hình `OPENAI_API_KEY`, hoặc LLM lỗi / quá thời gian / trả kết quả sai. Lặp mẫu 7 ngày của đặc tả (mục 10), mỗi chu kỳ 7 ngày dịch sang chủ đề ưu tiên kế tiếp; ngày 7, 14… và ngày cuối là "Tổng hợp" (`topicId: null`, `difficulty: null`, `questionCount: 0`). `reason` = `null`. Nếu LLM có cấu hình mà thất bại thì `notice` có câu thông báo.
- Chỉ gửi cho LLM tên/mã chủ đề và số liệu học tập, **không** gửi họ tên, email, mã học sinh.
- Biến môi trường (tùy chọn, xem `backend/.env.example`): `OPENAI_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS` (mặc định 30000), `LLM_PLAN_CACHE_MINUTES` (mặc định 360).
- Mỗi lộ trình tạo ra đều được **lưu vào bảng `study_plans`** (mỗi lần tạo lại là một dòng mới, giữ lịch sử). `options` là ràng buộc đã chọn (`days` = số ngày thực tế sau khi giới hạn), không lưu `refresh`. Lưu lỗi thì trả lỗi 500, không trả lộ trình chưa lưu.
- **Chặng (`phase`)**: chỉ có khi nhập `examDate` (không nhập thì `phase = null`). Một lộ trình tối đa 30 ngày; nếu ngày thi xa hơn, lộ trình là một chặng. `daysUntilExam` tính từ `startDate`; `isFinal = true` khi chặng kéo tới sát ngày thi (`daysUntilExam ≤ totalDays`); `estimatedTotal = number + ⌈(daysUntilExam − totalDays) / totalDays⌉`. Ví dụ hôm nay 07/12/2026, thi 30/03/2027 (còn 113 ngày), lộ trình 30 ngày → chặng 1, ước tính 4 chặng, từ 07/12/2026 đến 05/01/2027. Chặng lưu chung cột `options` của `study_plans` (không đổi cấu trúc bảng) nhưng trả riêng ở trường `phase`.
- Tạo lại (không có `nextPhase`) với cùng `examDate` thì giữ số chặng của lộ trình gần nhất; đổi `examDate` thì về chặng 1.
- `nextPhase = true` trả `400` khi: chưa có lộ trình theo ngày thi, lộ trình gần nhất đã là chặng cuối, chặng hiện tại chưa xong hết các ngày **và** chưa qua `endDate`, hoặc ngày thi của chặng trước đã qua.
- LLM nhận thêm `constraints.phase` (`number`, `estimatedTotal`, `isFinal`, `daysAfterPlan`): chặng chưa phải cuối thì ngày cuối là đề tổng hợp đánh giá cuối chặng, tập trung lấp lỗ hổng; chặng cuối thì tăng đề tổng hợp về cuối và ưu tiên chủ đề có điểm ưu tiên cao nhất.

## `GET /api/learning/plan?subject=TOAN`

Cần đăng nhập. Trả lộ trình **gần nhất** đã lưu của học sinh trong môn, cùng cấu trúc với kết quả `generate-plan` (kèm `doneDays` hiện tại). `data = null` nếu chưa tạo lộ trình nào. `400` nếu thiếu hoặc sai mã môn. Trang phân tích gọi API này khi mở để hiện lại lộ trình và điền lại form.

## `PATCH /api/learning/plans/:id/progress`

Cần đăng nhập. Lưu các ngày đã đánh dấu hoàn thành (ghi đè cả danh sách).

```json
{ "doneDays": [1, 2, 4] }
```

- `doneDays`: mảng số nguyên, mỗi số từ 1 đến `totalDays` của lộ trình; trùng thì bỏ, tự sắp xếp tăng dần. Mảng rỗng = bỏ hết đánh dấu.
- Trả lộ trình đã cập nhật (cùng cấu trúc như trên).
- `404` nếu lộ trình không tồn tại **hoặc thuộc học sinh khác** (không tiết lộ lộ trình của người khác có tồn tại hay không). `400` nếu ngày vượt quá số ngày của lộ trình.
- Bảng `study_plans` được thêm vào cuối `sql/schema.sql` (`CREATE TABLE IF NOT EXISTS`), tạo bằng `npm run db:init` (chạy lại an toàn). Các cột `options`, `tips`, `days`, `done_days` kiểu `JSON` (cần MySQL 5.7.8 trở lên).

## Luyện tập theo chủ đề (có lưu, tính vào phân tích)

Cần đăng nhập. Dùng cho nút "Luyện ngay" ở thẻ khuyến nghị.

- `GET /api/learning/practice?topic=3&difficulty=EASY&count=10` — bốc ngẫu nhiên tối đa `count` (mặc định 10, tối đa 30) câu của chủ đề, ưu tiên đúng `difficulty` (`EASY|MEDIUM|HARD`, tùy chọn), thiếu thì bổ sung từ độ khó khác. Trả `{ topic: {id,name,subjectCode}, difficulty, questions: [{id, order, type, content, options?, statements?}], ticket }`. `ticket` là phiếu do máy chủ ký (hạn 12 giờ), ghi lại đúng học sinh, chủ đề và các câu đã phát. **Không** kèm đáp án đúng/lời giải. `404` nếu chủ đề không có câu hỏi.
- `POST /api/learning/practice/check` — body `{ topicId, ticket, answers: { [questionId]: answer } }` (định dạng answer giống nộp đề: MCQ `"A"`, đúng/sai `{a:true,...}`, trả lời ngắn `"12"`). Chỉ chấm và trả đáp án các câu ghi trong `ticket` (không nhận danh sách mã câu từ client, để không thể xin đáp án của đề đang thi). `400` nếu phiếu thiếu, sai, hết hạn hoặc của người khác. Trả `{ sessionId, totalQuestions, correctCount, questions: [...] }` với mỗi câu có đáp án đúng + `explanation`, cùng cấu trúc câu trong `GET /api/attempts/:id`.
- Kết quả được lưu vào 2 bảng MỚI `practice_sessions` + `practice_answers` (đã thêm vào cuối `sql/schema.sql`, tạo bằng `CREATE TABLE IF NOT EXISTS` nên `npm run db:init` chạy lại an toàn). Không sửa bảng cũ vì `exam_attempts.exam_id` bắt buộc gắn đề thi.
- `learning.model.ts` (analytics) và `recommendation.model.ts` đọc câu trả lời từ `UNION ALL` của `attempt_answers` và `practice_answers`, nên luyện theo chủ đề cập nhật mức thành thạo và khuyến nghị.

## Tiến bộ theo thời gian

`GET /api/learning/progress?subject=TOAN` (cần đăng nhập). Gộp câu trả lời của bài làm đề và luyện theo chủ đề.

```json
{
  "subjectCode": "TOAN", "totalAnswered": 38,
  "daily": [{ "date": "2026-10-17", "answered": 22, "correct": 6, "accuracy": 27, "cumulativeAccuracy": 27 }],
  "improvements": [{
    "topicId": 3, "topicName": "…", "beforeAccuracy": 27, "beforeAnswered": 22,
    "afterAccuracy": 50, "afterAnswered": 16, "delta": 23, "sessions": 1
  }]
}
```

- `daily`: theo ngày (tối đa 60 ngày gần nhất); `cumulativeAccuracy` là % đúng tích lũy từ đầu đến hết ngày đó.
- `improvements`: chỉ các chủ đề đã luyện riêng. `before*` = kết quả khi làm đề **trước** lượt luyện chủ đề đầu tiên (`null` nếu chưa có), `after*` = kết quả trong các lượt luyện chủ đề, `delta = after - before` (điểm %).
