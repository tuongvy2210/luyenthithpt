# THPT AI – Backend (Nhóm 05)

Backend **Node.js + Express + TypeScript + MySQL** cho website ôn luyện thi tốt nghiệp THPT tích hợp AI.

---

## 1. Yêu cầu Hệ thống & Phiên bản

Để đảm bảo dự án chạy ổn định và không gặp lỗi xung đột phiên bản giữa các máy khác nhau, bạn cần chuẩn bị các công cụ với phiên bản tương ứng bên dưới:

| Công cụ | Phiên bản bắt buộc | Phiên bản khuyên dùng | Ghi chú |
|---|---|---|---|
| **Node.js** | `>= 18.0.0` | **v20.x LTS** hoặc **v22.x LTS** | Đã khai báo trong `package.json` (`engines`) |
| **npm** | `>= 9.0.0` | **v10.x** | Đi kèm sẵn với Node.js 18/20/22 |
| **MySQL Server** | `>= 8.0` | **8.0.x** | Đảm bảo service MySQL đang chạy |
| **TypeScript** | `^5.0` hoặc `^7.0` | **7.0.2** | Được quản lý qua `package.json` |

> **Dành cho người dùng NVM (Node Version Manager):**
> Trong thư mục dự án đã có sẵn file `.nvmrc`. Bạn chỉ cần mở terminal trong thư mục project và chạy:
> ```bash
> nvm use
> ```
> NVM sẽ tự động chuyển sang phiên bản Node.js phù hợp (Node.js 20).

---

## 2. Hướng dẫn Cài đặt & Khởi chạy (Dành cho người clone project)

### Bước 1: Clone Repository
```bash
git clone <URL_REPOSITORY_CỦA_BẠN>
cd thpt-ai-backend
```

### Bước 2: Cài đặt đúng phiên bản Dependencies (Rất quan trọng)
Để đảm bảo tất cả các package trong `node_modules` được cài đặt **chính xác 100%** theo phiên bản đã được test ổn định (tránh bị lỗi lệch phiên bản package):

```bash
# Đăng ký đúng phiên bản bằng npm ci (Clean Install từ package-lock.json)
npm ci
```

*(Nếu không dùng `npm ci`, bạn có thể chạy `npm install`, nhưng `npm ci` được khuyến nghị cho môi trường phát triển nhóm để tránh xung đột `package-lock.json`).*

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
PORT=4000
NODE_ENV=development

# Cấu hình MySQL Database
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=nhom05_thpt_ai

# Cấu hình JWT Secret
JWT_ACCESS_SECRET=super_secret_access_key_123!@#
JWT_REFRESH_SECRET=super_secret_refresh_key_456!@#

# Cấu hình Email SMTP (gửi mã OTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="THPT AI Support <your-email@gmail.com>"
```

### Bước 4: Khởi tạo Database & Dữ liệu ban đầu
Chạy script khởi tạo tự động (script này sẽ tạo Database `nhom05_thpt_ai`, tạo các bảng dữ liệu và tài khoản Admin mặc định):

```bash
npm run db:init
```

> **Tài khoản Admin mặc định sau khi db:init:**
> - **Email:** `admin@example.com`
> - **Mật khẩu:** `Admin@12345`

### Bước 5: Chạy ứng dụng

#### 🔹 Chạy ở môi trường Development (Có hot-reload với `tsx`):
```bash
npm run dev
```
Server sẽ chạy tại địa chỉ: **`http://localhost:4000`**

Kiểm tra trạng thái server bằng cách truy cập:  
`http://localhost:4000/api/health` → Nhận về JSON `{"success": true, "message": "API OK", ...}`.

#### 🔹 Biên dịch & Chạy ở môi trường Production:
```bash
# Biên dịch TypeScript sang JavaScript (thư mục dist/)
npm run build

# Chạy server ứng dụng sản phẩm
npm start
```

---

## 3. Danh sách các Lệnh (Scripts) trong `package.json`

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Chạy ứng dụng TypeScript ở chế độ Dev (tự khởi động lại khi sửa file bằng `tsx watch`) |
| `npm run build` | Biên dịch toàn bộ mã nguồn TypeScript (`src/`) sang JavaScript trong thư mục `dist/` |
| `npm start` | Chạy file đã biên dịch `dist/server.js` ở môi trường Production |
| `npm run db:init` | Khởi tạo cấu trúc Database MySQL & tạo tài khoản Admin mặc định |

---

## 4. Hướng dẫn Test API bằng Postman

1. Mở Postman → Chọn **Import** → Chọn file `postman/THPT-AI-Backend.postman_collection.json`.
2. Biến `baseUrl` mặc định là `http://localhost:4000/api`.
3. Kiểm tra theo thứ tự quy trình Auth:
   1. **Health Check** (`GET /api/health`)
   2. **Register** (`POST /api/auth/register`) → Hệ thống gửi mã OTP qua Email.
   3. **Verify OTP** (`POST /api/auth/verify`) → Xác thực mã OTP và hoàn tất đăng ký.
   4. **Login** (`POST /api/auth/login`) → Nhận `accessToken` & `refreshToken` (tự động lưu vào biến collection).
   5. **Get Me** (`GET /api/auth/me`) → Lấy thông tin cá nhân.
   6. **Refresh Token** (`POST /api/auth/refresh`) → Cấp mới `accessToken`.
   7. **Logout** (`POST /api/auth/logout`) → Thu hồi phiên đăng nhập.

---

## 5. Danh sách Endpoints (API Overview)

| Method | Endpoint | Quyền truy cập | Mô tả |
|---|---|---|---|
| `GET` | `/api/health` | Public | Kiểm tra trạng thái Server & MySQL |
| `POST` | `/api/auth/register` | Public | Gửi mã OTP xác nhận đăng ký tài khoản qua Email |
| `POST` | `/api/auth/verify` | Public | Xác thực mã OTP → Tạo tài khoản DB & trả về Token |
| `POST` | `/api/auth/resend-code` | Public | Gửi lại mã OTP qua Email |
| `POST` | `/api/auth/login` | Public | Đăng nhập (`accessToken` 15 phút, `refreshToken` 7 ngày) |
| `POST` | `/api/auth/forgot-password` | Public | Gửi mã OTP khôi phục mật khẩu qua Email |
| `POST` | `/api/auth/reset-password` | Public | Xác thực mã OTP & Đặt mật khẩu mới |
| `POST` | `/api/auth/refresh` | Public | Đổi Refresh Token lấy cặp Token mới |
| `POST` | `/api/auth/logout` | Public | Thu hồi Refresh Token (Đăng xuất) |
| `GET` | `/api/auth/me` | Logged in | Lấy thông tin tài khoản hiện tại |
| `PUT` | `/api/auth/me` | Logged in | Cập nhật thông tin cá nhân (`fullName`, `targetScore`, ...) |
| `GET` | `/api/users` | Admin | Lấy danh sách người dùng (phân trang) |
| `POST` | `/api/users` | Admin | Tạo người dùng mới (bao gồm quyền Admin) |
| `POST` | `/api/mail/test` | Public | Gửi email thử nghiệm |

---

## 6. Cấu trúc Thư mục Dự án (TypeScript)

```text
thpt-ai-backend/
├── .env / .env.example      # Cấu hình biến môi trường
├── .nvmrc                   # Khai báo phiên bản Node.js (v20) cho NVM
├── package.json             # Danh sách dependencies & scripts
├── tsconfig.json            # Cấu hình biên dịch TypeScript
├── tsconfig.build.json      # Cấu hình build cho Production
├── sql/
│   └── schema.sql           # Schema cơ sở dữ liệu MySQL
├── scripts/
│   └── init-db.ts           # Script khởi tạo DB & Admin
├── postman/                 # File import collection Postman
├── dist/                    # Mã nguồn sau khi build (tsc)
└── src/
    ├── server.ts            # Entry point chính của ứng dụng
    ├── app.ts               # Cấu hình ứng dụng Express (Middlewares, Routes, Error Handler)
    ├── config/              # Cấu hình db.ts (MySQL Pool), env.ts
    ├── controllers/         # Xử lý logic Request/Response
    ├── services/            # Xử lý nghiệp vụ chính (Auth, Mail, User, ...)
    ├── models/              # Truy vấn dữ liệu MySQL
    ├── routes/              # Khai báo các đường dẫn API
    ├── middlewares/         # Middlewares (Auth JWT, Roles, Validation, Error)
    ├── validators/          # Validation schema (express-validator)
    ├── utils/               # Helper functions (jwt, ApiError, response, asyncHandler)
    ├── types/               # TypeScript type definitions (express.d.ts)
    └── ai/                  # Module tích hợp AI (dành cho các giai đoạn sau)
```

---

## 7. Các Lỗi Thường Gặp & Cách Khắc Phục (Troubleshooting)

### 1. Lỗi `TypeError: Cannot read properties of undefined (reading 'fileExists')`
* **Nguyên nhân:** Do sử dụng `ts-node` / `ts-node-dev` cũ không tương thích với TypeScript v7.x / Node.js mới.
* **Cách khắc phục:** Dự án đã chuyển sang sử dụng `tsx` làm TypeScript runner. Đảm bảo bạn chạy dự án bằng `npm run dev` chứ không gọi trực tiếp `ts-node`.

### 2. Lỗi `ER_ACCESS_DENIED_ERROR` hoặc `ECONNREFUSED`
* **Nguyên nhân:** Đặt sai mật khẩu MySQL hoặc dịch vụ MySQL chưa được khởi chạy trong máy.
* **Cách khắc phục:** Kiểm tra lại file `.env` các giá trị `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`. Đảm bảo MySQL service đang chạy.

### 3. Lỗi xung đột Version sau khi `git pull`
* **Cách khắc phục:** Xóa thư mục `node_modules` và chạy lại lệnh cài đặt chuẩn:
```bash
# Windows (PowerShell):
Remove-Item -Recurse -Force node_modules
npm ci

# Linux / macOS:
rm -rf node_modules
npm ci
```
