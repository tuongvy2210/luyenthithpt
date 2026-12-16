# Ôn Thi THPT – Hệ thống ôn luyện thi tốt nghiệp THPT & ĐGNL tích hợp AI

| Thư mục | Công nghệ | Cổng |
|---|---|---|
| `backend/` | Node.js, Express, TypeScript, MySQL (`mysql2`), JWT, Jest | 8080 |
| `frontend/` | React 18 + Vite, React Router, Axios, Recharts, Playwright | 5173 |
| `ai-service/` | Python FastAPI (xác thực cùng JWT) | 8000 |

## Cài đặt & Chạy dự án

```bash
# 1. Cấu hình biến môi trường cho Backend
#    Copy backend/.env.example thành backend/.env rồi điền thông tin MySQL, JWT, Mail, Google OAuth
#    (file .env không đưa lên git)

# 2. Backend
cd backend && npm install && npm run dev       # http://localhost:8080 (health: /api/health)

# 3. Frontend
cd frontend && npm install && npm run dev      # http://localhost:5173

# 4. AI service (tuỳ chọn)
cd ai-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
```

## Hướng dẫn kiểm thử tự động (Backend & Frontend)

> Cả bộ test **Backend (Jest)** và **Frontend (Playwright)** đều đã được mock tầng dữ liệu/API, nên các thành viên có thể chạy độc lập ngay trên máy cá nhân mà **không cần kết nối MySQL** hay bật sẵn server backend.

### 1. Kiểm thử Backend – Unit Test & Độ phủ (Jest)

- **Vị trí code test:** `backend/tests/unit/` (14 file / 107 test cases phủ các module Auth, Middleware, User, Exam, Subject, Topic, Attempt, Practice, Progress, Learning, Recommendation, Dashboard, Setting, ExamGrading).
- **Cài đặt (chỉ cần làm 1 lần sau khi pull code):**
  ```bash
  cd backend
  npm install
  ```
- **Các lệnh chạy test:**
  ```bash
  # Chạy toàn bộ Unit Test
  npm test

  # Chạy Unit Test kèm bảng thống kê độ phủ code (Coverage -> sinh thư mục backend/coverage/)
  npm run test:coverage

  # Chạy ở chế độ watch (tự chạy lại khi sửa code)
  npm run test:watch

  # Chạy riêng 1 file test cụ thể
  npx jest tests/unit/examGrading.util.test.ts

  # Kiểm tra kiểu TypeScript cho thư mục test và build backend
  npx tsc -p tests/tsconfig.json --noEmit
  npm run build
  ```

### 2. Kiểm thử API tự động (Postman / Newman)

- **Vị trí file:**
  - Collection: `backend/tests/api/OnThi_THPT_API.postman_collection.json` (5 nhóm, **30 request / 124 assertion** phủ Public API, JWT Auth & Refresh Token rotation, Bảo mật Helmet/SQLi/Token giả, CRUD Chủ đề & dọn dữ liệu, Logout/Blacklist token).
  - Environment: `backend/tests/api/OnThi_THPT_Local.postman_environment.json` (`baseUrl`, `adminEmail`, `adminPassword`, `maxResponseMs`).
- **Yêu cầu:** Cần bật backend trước (`cd backend && npm run dev`).
- **Cách 1 – Chạy tự động bằng dòng lệnh (Newman) & xuất báo cáo HTML:**
  ```bash
  # Chạy toàn bộ 30 API test (sử dụng tài khoản admin trong environment hoặc truyền đè bằng --env-var)
  cd backend
  npm run test:api

  # Hoặc chạy kèm tài khoản admin từ file backend/.env:
  npx newman run tests/api/OnThi_THPT_API.postman_collection.json \
    -e tests/api/OnThi_THPT_Local.postman_environment.json \
    --env-var "adminEmail=<ADMIN_EMAIL>" \
    --env-var "adminPassword=<ADMIN_PASSWORD>"
  ```
  - Báo cáo HTML chi tiết được tự động xuất tại `backend/tests/api/reports/api-test-report.html` (mở bằng trình duyệt để xem & chụp ảnh đưa vào báo cáo).
- **Cách 2 – Chạy trực tiếp trên ứng dụng Postman Desktop:**
  1. Mở Postman → **Import** cả 2 file trong `backend/tests/api/`.
  2. Chọn Environment **`Ôn Thi THPT - Local`** ở góc phải trên (cập nhật `adminPassword` đúng với `backend/.env` nếu đã đổi).
  3. Bấm **Run collection** trên `Ôn Thi THPT - API Automation Tests` để chạy tuần tự toàn bộ 30 request.

### 3. Kiểm thử Frontend – UI E2E Test (Playwright)

- **Vị trí code test:** `frontend/tests/e2e/ui-flows.spec.js` (8 kịch bản `UI-01` → `UI-08`: Trang chủ, Đăng nhập thành công/thất bại, Validation đăng ký, Lọc & tìm kiếm kho đề thi, Bảo vệ phân quyền `/admin`, Đăng nhập Admin & Dashboard, Lọc ngày kích hoạt Skeleton Loading).
- **Cài đặt (chỉ cần làm 1 lần sau khi pull code):**
  ```bash
  cd frontend
  npm install
  npx playwright install chromium
  ```
- **Các lệnh chạy test:**
  ```bash
  # Chạy toàn bộ test UI tự động (headless – Playwright tự khởi chạy Vite ở cổng 4173)
  npm run test:e2e

  # Chạy có mở cửa sổ trình duyệt để quan sát thao tác trực tiếp (phù hợp khi demo)
  npm run test:e2e:headed

  # Mở báo cáo HTML sau khi chạy xong (để xem chi tiết từng bước & chụp ảnh báo cáo)
  npm run test:e2e:report

  # Kiểm tra build production của Frontend
  npm run build
  ```

### 4. Lệnh chạy nhanh từ thư mục gốc (root)

Nếu đang đứng ở thư mục gốc của repo (`luyenthithpt/`), có thể chạy nhanh mà không cần `cd`:

```bash
# Backend Unit Test + Coverage (không cần bật server/MySQL)
npm --prefix backend run test:coverage

# Backend API Test bằng Newman (cần bật backend trước)
npm --prefix backend run test:api

# Backend Kiểm thử hiệu năng (Grafana k6 Web Dashboard) & Bảo mật (cần bật backend trước)
npm --prefix backend run test:k6
npm --prefix backend run test:security

# Frontend Playwright UI Test (không cần bật backend/MySQL)
npm --prefix frontend run test:e2e
```

## API chính

Xem đầy đủ hợp đồng API tại [API_CONTRACT.md](API_CONTRACT.md). Một số endpoint xác thực cơ bản:

| Method | URL | Auth | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | | Đăng ký và gửi mã OTP qua email |
| POST | `/api/auth/verify` | | Xác thực OTP để hoàn tất đăng ký |
| POST | `/api/auth/login` | | Đăng nhập học sinh bằng email **hoặc** số điện thoại |
| POST | `/api/auth/admin/login` | | Đăng nhập khu vực quản trị (chỉ role `ADMIN`) |
| POST | `/api/auth/logout` | ✔ | Đăng xuất: thu hồi token (blacklist theo `jti`) |
| GET | `/api/auth/me` | ✔ | Thông tin người dùng hiện tại |
| PUT | `/api/users/me` | ✔ | Cập nhật hồ sơ |
| PUT | `/api/auth/change-password` | ✔ | Đổi mật khẩu |
| POST | `/api/users/me/avatar` | ✔ | Upload ảnh đại diện (multipart `file`, ≤ 2MB) |

Header: `Authorization: Bearer <accessToken>`

## Ghi chú

- `JWT_ACCESS_SECRET` phải đồng bộ giữa `backend` và `ai-service`. Đổi secret mặc định trước khi deploy.
- Đăng xuất lưu `jti` vào bảng `revoked_tokens`; bản ghi hết hạn được dọn định kỳ mỗi giờ.
- Nếu VS Code báo lỗi đỏ `Cannot find name 'jest'` ở các file trong `backend/tests/`, bấm `Ctrl + Shift + P` → chạy **`TypeScript: Restart TS Server`** (cấu hình type đã được khai báo trong `backend/tests/tsconfig.json`).
