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
  "grade": 12,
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
| `grade` | `10`, `11`, `12` hoặc `null` |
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
{ "fullName": "Nguyễn Văn A", "email": "a@gmail.com", "phone": "0912345678", "password": "123456", "grade": 12 }
```

| Trường | Bắt buộc | Kiểm tra |
|---|---|---|
| `fullName` | ✔ | không rỗng, tối đa 100 ký tự |
| `email` | ✔ | đúng định dạng email; lưu dạng chữ thường |
| `phone` | | `null`/rỗng, hoặc khớp `^0[35789][0-9]{8}$` |
| `password` | ✔ | 6–64 ký tự; lưu bằng **bcrypt** |
| `grade` | | 10–12 |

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
  "grade": 11,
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
- Database MySQL `dolthpt`, bảng tối thiểu:
  - `users`: id, email (unique), phone (unique, null được), password (bcrypt), full_name, avatar_url, birth_date, gender, grade, school, province, target_exam, role, created_at, updated_at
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
  "grade": 12,
  "examType": "THPT",
  "questionCount": 50,
  "durationMinutes": 90,
  "attemptCount": 1520,
  "createdAt": "2026-09-01T08:00:00"
}
```

| Trường | Giá trị hợp lệ |
|---|---|
| `grade` | `10`, `11`, `12` |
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
| `grade` | 10, 11 hoặc 12 | tất cả |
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
| III | Trắc nghiệm trả lời ngắn (điền đáp án số) | 6 | 0,5đ/câu → 3đ |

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
      "grade": 12,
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

# Quản trị đề thi (đề xuất từ FE – ưu tiên thấp, FE đang chạy mock)

Trang "Quản lý đề thi" trong khu vực `/quan-tri` (chỉ role `ADMIN` vào được, dùng lại `authorize('ADMIN')`
đã có sẵn). Toàn bộ phần này **hiện tại hoàn toàn mock phía FE** vì BE chưa có bảng lưu đề thi/câu hỏi —
không khẩn cấp, làm sau khi rảnh. Quản lý người dùng (danh sách + tạo tài khoản) thì đã dùng thẳng
`GET /api/users` và `POST /api/users` có sẵn, không cần thêm gì.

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
  "grade": 12,
  "examType": "THPT",
  "durationMinutes": 90,
  "description": "Mô tả ngắn về đề thi"
}
```
Response **201**: trả về `ExamSummary` (xem định nghĩa ở phần "Kho đề thi") của đề vừa tạo.

## PUT `/api/exams/{id}` – Sửa thông tin đề thi (ADMIN)

Request: giống `POST /api/exams`, các field đều optional (chỉ gửi field muốn đổi).
Response **200**: `ExamSummary` sau khi cập nhật.

## DELETE `/api/exams/{id}` – Xoá đề thi (ADMIN)

Response **200**: `{ "message": "Đã xoá đề thi" }`. Lỗi **404** nếu `id` không tồn tại.

Lưu ý: 3 API tạo/sửa/xoá ở trên chỉ đổi **thông tin đề** (tiêu đề, môn, lớp, loại đề, thời lượng, mô tả),
chưa bao gồm soạn/sửa nội dung từng câu hỏi bên trong đề — phần đó để sau nếu cần, hiện FE chưa có giao diện.

- `avgPercent`/`bestPercent`: phần trăm điểm (`score/totalScore`) trung bình và cao nhất, làm tròn số nguyên.
- `bySubject`: sắp xếp giảm dần theo `count`, FE lấy phần tử đầu làm "Môn luyện nhiều nhất".
- Chưa làm bài nào thì trả về `{ "totalAttempts": 0, "avgPercent": 0, "bestPercent": 0, "bySubject": [] }`.
