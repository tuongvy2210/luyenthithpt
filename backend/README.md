# THPT AI – Backend

Backend **Node.js + Express + TypeScript + MySQL** cho website ôn luyện thi tốt nghiệp THPT tích hợp AI.

---

## 1. Yêu cầu Hệ thống & Phiên bản

Để đảm bảo dự án chạy ổn định và không gặp lỗi xung đột phiên bản giữa các máy khác nhau, bạn cần chuẩn bị các công cụ với phiên bản tương ứng bên dưới:

| Công cụ          | Phiên bản bắt buộc | Phiên bản khuyên dùng            | Ghi chú                                      |
| ---------------- | ------------------ | -------------------------------- | -------------------------------------------- |
| **Node.js**      | `>= 18.0.0`        | **v20.x LTS** hoặc **v22.x LTS** | Đã khai báo trong `package.json` (`engines`) |
| **npm**          | `>= 9.0.0`         | **v10.x**                        | Đi kèm sẵn với Node.js 18/20/22              |
| **MySQL Server** | `>= 8.0`           | **8.0.x**                        | Đảm bảo service MySQL đang chạy              |
| **TypeScript**   | `^5.0` hoặc `^7.0` | **7.0.2**                        | Được quản lý qua `package.json`              |

> **Dành cho người dùng NVM (Node Version Manager):**
> Trong thư mục dự án đã có sẵn file `.nvmrc`. Bạn chỉ cần mở terminal trong thư mục project và chạy:
>
> ```bash
> nvm use
> ```
>
> NVM sẽ tự động chuyển sang phiên bản Node.js phù hợp (Node.js 20).

---

## 2. Hướng dẫn Cài đặt & Khởi chạy (Dành cho người clone project)

### Bước 1: Clone Repository

```bash
git clone https://github.com/tuongvy2210/luyenthithpt.git
cd luyenthithpt/backend
```

### Bước 2: Cài đặt đúng phiên bản Dependencies (Rất quan trọng)

Để đảm bảo tất cả các package trong `node_modules` được cài đặt **chính xác 100%** theo phiên bản đã được test ổn định (tránh bị lỗi lệch phiên bản package):

```bash
# Cài đặt chính xác phiên bản bằng npm ci (Clean Install từ package-lock.json)
npm ci
```

_(Nếu không dùng `npm ci`, bạn có thể chạy `npm install`, nhưng `npm ci` được khuyến nghị cho môi trường phát triển nhóm để tránh xung đột `package-lock.json`)._

### Bước 3: Cấu hình biến môi trường (`.env`)

Tạo file `.env` từ file mẫu `.env.example`:

**Trên Linux / macOS / Git Bash:**

```bash
cp .env.example .env
```

**Trên Windows (PowerShell / CMD):**

```bash
copy .env.example .env
```

Mở file `.env` vừa tạo và chỉnh sửa các thông số kết nối Database MySQL & Email:

```ini
PORT=8080
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173,http://localhost:3000

# Cấu hình MySQL Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=thpt_ai_db

# Cấu hình JWT Secret
JWT_ACCESS_SECRET=your_jwt_access_secret_key_base64_encoded
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_base64_encoded

# Cấu hình Email SMTP (gửi mã OTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="THPT AI Support <your-email@gmail.com>"
```

### Bước 4: Khởi tạo Database & Dữ liệu ban đầu

Chạy script khởi tạo tự động (script này sẽ tạo Database `thpt_ai_db`, khởi tạo cấu trúc các bảng dữ liệu và tài khoản Admin mặc định):

```bash
npm run db:init
```

> **Tài khoản Admin mặc định sau khi `db:init`:**
>
> Thông tin đăng nhập được đọc từ biến `ADMIN_EMAIL` và `ADMIN_PASSWORD` trong file `.env` của bạn (không lưu mật khẩu trực tiếp trong README hay trên Git). Hãy đổi mật khẩu mạnh ngay khi triển khai thực tế.

### Bước 5: Chạy ứng dụng

#### 🔹 Chạy ở môi trường Development (Có hot-reload với `tsx`):

```bash
npm run dev
```

Server sẽ chạy tại địa chỉ: **`http://localhost:8080`**

Kiểm tra trạng thái server bằng cách truy cập:  
`http://localhost:8080/api/health` → Nhận về JSON `{"success": true, "message": "API and database operating normally", ...}`.

#### 🔹 Biên dịch & Chạy ở môi trường Production:

```bash
# Biên dịch TypeScript sang JavaScript (thư mục dist/)
npm run build

# Chạy server ứng dụng sản phẩm
npm start
```

---

## 3. Danh sách các Lệnh (Scripts) trong `package.json`

| Lệnh                    | Mô tả                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`           | Chạy ứng dụng TypeScript ở chế độ Dev (tự khởi động lại khi sửa file bằng `tsx watch`) |
| `npm run build`         | Biên dịch toàn bộ mã nguồn TypeScript (`src/`) sang JavaScript trong thư mục `dist/`   |
| `npm start`             | Chạy file đã biên dịch `dist/server.js` ở môi trường Production                        |
| `npm test`              | Chạy toàn bộ Unit Test bằng Jest (`tests/unit/`, không cần kết nối MySQL)              |
| `npm run test:coverage` | Chạy Unit Test kèm đo độ phủ code, xuất báo cáo HTML vào thư mục `coverage/`           |
| `npm run test:watch`    | Chạy Jest ở chế độ watch (tự chạy lại khi chỉnh sửa code)                              |
| `npm run test:api`      | Chạy 30 API test tự động bằng Newman và xuất báo cáo HTML                              |
| `npm run test:k6`       | Chạy kiểm thử hiệu năng chuẩn **Grafana k6** (ramp-up 4 giai đoạn) & xuất Web Dashboard HTML |
| `npm run test:security` | Chạy 10 hạng mục kiểm thử bảo mật (OWASP + `npm audit`) & xuất báo cáo HTML            |
| `npm run db:init`       | Khởi tạo cấu trúc Database MySQL & tạo tài khoản Admin theo `.env`                     |
| `npm run seed:topics`   | Bổ sung dữ liệu chủ đề còn thiếu vào Database                                          |

---

## 4. Hướng dẫn Kiểm thử Tự động (Unit Test & API Test)

### 4.1. Unit Test & Đo độ phủ (Jest)

- **Vị trí:** `tests/unit/` (14 file / 107 test cases, đã mock tầng model/DB nên **không cần MySQL**).
- **Chạy kiểm thử:**
  ```bash
  npm test
  npm run test:coverage
  ```
- **Thư mục `coverage/`:** Được Jest tự động sinh ra khi chạy `npm run test:coverage`. Mở `coverage/lcov-report/index.html` bằng trình duyệt để xem báo cáo độ phủ chi tiết theo từng dòng/nhánh (không commit thư mục này lên Git).

### 4.2. API Test tự động (Postman / Newman)

- **Vị trí:**
  - Collection: `tests/api/OnThi_THPT_API.postman_collection.json` (5 nhóm, 30 request / 124 assertion).
  - Environment: `tests/api/OnThi_THPT_Local.postman_environment.json`.
- **Chạy bằng Newman CLI (cần bật backend trước bằng `npm run dev`):**
  ```bash
  npx newman run tests/api/OnThi_THPT_API.postman_collection.json \
    -e tests/api/OnThi_THPT_Local.postman_environment.json \
    --env-var "adminEmail=<ADMIN_EMAIL>" \
    --env-var "adminPassword=<ADMIN_PASSWORD>" \
    --reporters "cli,htmlextra" \
    --reporter-htmlextra-export tests/api/reports/api-test-report.html
  ```
- **Chạy trên Postman Desktop:** Import cả 2 file trong `tests/api/`, chọn Environment `Ôn Thi THPT - Local`, điền `adminEmail` và `adminPassword` (theo `.env` của bạn) rồi bấm **Run collection**.

### 4.3. Kiểm thử Hiệu năng (Grafana k6) & Bảo mật (OWASP + `npm audit`)

- **Kiểm thử hiệu năng:** Xem hướng dẫn cài đặt k6 và các bước chạy chi tiết tại [tests/performance/README.md](tests/performance/README.md).
- **Kiểm thử bảo mật:** Xem hướng dẫn chạy 18 hạng mục OWASP (`SEC-01` → `SEC-18`) và lưu ý rate-limit tại [tests/security/README.md](tests/security/README.md).

---

## 5. Danh sách Endpoints (API Overview)

| Method | Endpoint                    | Quyền truy cập | Mô tả                                                                                                                      |
| ------ | --------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/health`               | Public         | Kiểm tra trạng thái Server & MySQL                                                                                         |
| `POST` | `/api/auth/register`        | Public         | Gửi mã OTP xác nhận đăng ký tài khoản qua Email                                                                            |
| `POST` | `/api/auth/verify`          | Public         | Xác thực mã OTP → Tạo tài khoản DB & trả về Token                                                                          |
| `POST` | `/api/auth/resend-code`     | Public         | Gửi lại mã OTP qua Email                                                                                                   |
| `POST` | `/api/auth/login`           | Public         | Đăng nhập bằng Email hoặc Số điện thoại                                                                                    |
| `POST` | `/api/auth/forgot-password` | Public         | Gửi mã OTP khôi phục mật khẩu qua Email                                                                                    |
| `POST` | `/api/auth/reset-password`  | Public         | Xác thực mã OTP & Đặt mật khẩu mới                                                                                         |
| `POST` | `/api/auth/refresh`         | Public         | Đổi Refresh Token lấy cặp Token mới                                                                                        |
| `POST` | `/api/auth/logout`          | Token          | Đăng xuất & Thu hồi Access Token (`revoked_tokens`) và Refresh Token (`refresh_tokens`)                                    |
| `PUT`  | `/api/auth/change-password` | Token          | Đổi mật khẩu tài khoản hiện tại                                                                                            |
| `GET`  | `/api/users/me`             | Token          | Lấy thông tin tài khoản cá nhân hiện tại                                                                                   |
| `PUT`  | `/api/users/me`             | Token          | Cập nhật thông tin hồ sơ cá nhân (`fullName`, `phone`, `birthDate`, `gender`, `grade`, `school`, `province`, `targetExam`) |
| `POST` | `/api/users/me/avatar`      | Token          | Tải ảnh đại diện avatar (Max 2MB, JPG/PNG/WEBP)                                                                            |
| `GET`  | `/api/users`                | Admin          | Lấy danh sách người dùng (phân trang, lọc role)                                                                            |
| `POST` | `/api/users`                | Admin          | Tạo người dùng mới (bao gồm tài khoản Admin)                                                                               |
| `POST` | `/api/mail/test`            | Public         | Thử nghiệm gửi email qua SMTP                                                                                              |

_(Chi tiết định dạng Request Body, Phản hồi thành công và Bảng mã lỗi của từng API xem tại [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md))._

---

## 6. Cấu trúc Thư mục Dự án (TypeScript)

```text
backend/
├── .env / .env.example      # Cấu hình biến môi trường
├── .gitignore               # Cấu hình loại trừ file git (bỏ qua uploads thử nghiệm, node_modules, .env)
├── .nvmrc                   # Khai báo phiên bản Node.js (v20) cho NVM
├── package.json             # Danh sách dependencies & scripts
├── tsconfig.json            # Cấu hình biên dịch TypeScript
├── tsconfig.build.json      # Cấu hình build cho Production
├── sql/
│   └── schema.sql           # Schema cơ sở dữ liệu MySQL mới nhất
├── scripts/
│   └── init-db.ts           # Script khởi tạo DB & Admin mặc định
├── jest.config.cjs          # Cấu hình Jest + esbuild transformer & v8 coverage
├── tests/
│   ├── unit/                # 14 file Unit Test hộp trắng (Jest)
│   ├── api/                 # Postman Collection & Environment (chạy qua Newman/Postman)
│   └── tsconfig.json        # Cấu hình TypeScript riêng cho thư mục tests/
├── coverage/                # Báo cáo độ phủ code do Jest sinh ra (bỏ qua trên Git)
├── docs/                    # Thư mục tài liệu dự án
│   ├── API_DOCUMENTATION.md # Tài liệu tổng hợp chi tiết toàn bộ API
│   ├── API_CONTRACT.md      # Quy ước định dạng API Contract với Frontend
│   └── CONG_NGHE_SU_DUNG.txt# Danh sách đầy đủ công nghệ & thư viện sử dụng
├── public/
│   └── uploads/             # Thư mục chứa tệp tải lên (Avatar)
│       └── avatars/
├── dist/                    # Mã nguồn sau khi build (tsc)
└── src/
    ├── server.ts            # Entry point chính của ứng dụng
    ├── app.ts               # Cấu hình Express (Middlewares, CORS, Helmet CORP, Routes, Error Handler)
    ├── config/              # Cấu hình db.ts (MySQL Pool), env.ts
    ├── controllers/         # Xử lý logic Request/Response
    ├── services/            # Xử lý nghiệp vụ chính (Auth, Mail, User, ...)
    ├── models/              # Truy vấn dữ liệu MySQL (User, PendingUser, PasswordReset, RefreshToken, RevokedToken)
    ├── routes/              # Khai báo các đường dẫn API (auth, users, mail)
    ├── middlewares/         # Middlewares (Auth JWT, Roles, Upload Multer, Validation, Error, Rate Limit)
    ├── validators/          # Validation schema (express-validator)
    ├── utils/               # Helper functions (jwt, ApiError, response, asyncHandler, html)
    └── types/               # TypeScript type definitions (express.d.ts)
```

---

## 7. Các Lỗi Thường Gặp & Cách Khắc Phục (Troubleshooting)

### 1. Lỗi `TypeError: Cannot read properties of undefined (reading 'fileExists')`

- **Nguyên nhân:** Do sử dụng `ts-node` / `ts-node-dev` cũ không tương thích với TypeScript v7.x / Node.js mới.
- **Cách khắc phục:** Dự án đã chuyển sang sử dụng `tsx` làm TypeScript runner. Đảm bảo bạn chạy dự án bằng `npm run dev` chứ không gọi trực tiếp `ts-node`.

### 2. Lỗi `ER_ACCESS_DENIED_ERROR` hoặc `ECONNREFUSED`

- **Nguyên nhân:** Đặt sai mật khẩu MySQL hoặc dịch vụ MySQL chưa được khởi chạy trong máy.
- **Cách khắc phục:** Kiểm tra lại file `.env` các giá trị `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`. Đảm bảo MySQL service đang chạy.

### 3. Lỗi `PayloadTooLargeError` / `File too large`

- **Nguyên nhân:** Tải ảnh đại diện có kích thước lớn hơn 2MB.
- **Cách khắc phục:** Nén bớt kích thước ảnh hoặc chọn tệp ảnh dung lượng `< 2MB`.

### 4. Lỗi xung đột Version sau khi `git pull`

- **Cách khắc phục:** Xóa thư mục `node_modules` và chạy lại lệnh cài đặt chuẩn:

```bash
# Windows (PowerShell):
Remove-Item -Recurse -Force node_modules
npm ci

# Linux / macOS:
rm -rf node_modules
npm ci
```
