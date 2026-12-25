# TÀI LIỆU TỔNG HỢP API HỆ THỐNG (THPT AI BACKEND)

Tài liệu này tổng hợp toàn bộ các API hiện có trong project backend (`http://localhost:8080/api`), phục vụ việc kết nối Frontend (React/Vite) và kiểm thử trực tiếp trên Postman.

---

## 📋 MỤC LỤC
1. [Quy ước Cấu trúc Response](#1-quy-ước-cấu-trúc-response)
2. [Nhóm API Kiểm tra Hệ thống (Health Check)](#2-nhóm-api-kiểm-tra-hệ-thống)
   - [API_HEALTH_01: GET /api/health](#21-api-kiểm-tra-trạng-thái-server-health-check)
3. [Nhóm API Xác thực & Tài khoản (Authentication)](#3-nhóm-api-xác-thực--tài-khoản)
   - [API_AUTH_01: POST /api/auth/register](#31-api-đăng-ký-tài-khoản)
   - [API_AUTH_02: POST /api/auth/verify](#32-api-xác-thực-otp-hoàn-tất-đăng-ký)
   - [API_AUTH_03: POST /api/auth/resend-code](#33-api-gửi-lại-mã-otp-đăng-ký)
   - [API_AUTH_04: POST /api/auth/login](#34-api-đăng-nhập-hệ-thống)
   - [API_AUTH_05: POST /api/auth/forgot-password](#35-api-quên-mật-khẩu-gửi-mã-otp)
   - [API_AUTH_06: POST /api/auth/reset-password](#36-api-đặt-lại-mật-khẩu)
   - [API_AUTH_07: POST /api/auth/refresh](#37-api-làm-mới-access-token-refresh-token)
   - [API_AUTH_08: POST /api/auth/logout](#38-api-đăng-xuất)
   - [API_AUTH_09: PUT /api/auth/change-password](#39-api-đổi-mật-khẩu)
   - [API_AUTH_10: GET /api/auth/google](#310-api-đăng-nhậpđăng-ký-bằng-google-oauth---lấy-url)
   - [API_AUTH_11: GET /api/auth/google/callback](#311-api-google-oauth-callback-xử-lý-tự-động)
   - [API_AUTH_12: POST /api/auth/google/exchange](#312-api-trao-đổi-mã-google-oauth-lấy-token)
4. [Nhóm API Hồ sơ Người dùng (User Profile & Avatar)](#4-nhóm-api-hồ-sơ-người-dùng)
   - [API_USER_01: GET /api/users/me](#41-api-xem-hồ-sơ-cá-nhân)
   - [API_USER_02: PUT /api/users/me](#42-api-cập-nhật-hồ-sơ-cá-nhân)
   - [API_USER_03: POST /api/users/me/avatar](#43-api-tải-lên-ảnh-đại-diện-avatar-upload)
5. [Nhóm API Quản trị viên (Admin Management)](#5-nhóm-api-quản-trị-viên)
   - [API_ADMIN_01: GET /api/users](#51-api-lấy-danh-sách-người-dùng)
   - [API_ADMIN_02: POST /api/users](#52-api-admin-tạo-tài-khoản-trực-tiếp)
   - [API_ADMIN_03: GET /api/users/{id}](#53-api-admin-xem-chi-tiết-người-dùng)
   - [API_ADMIN_04: PUT /api/users/{id}](#54-api-admin-cập-nhật-thông-tin-người-dùng)
   - [API_ADMIN_05: PATCH /api/users/{id}/status](#55-api-admin-khóamở-khóa-tài-khoản)
   - [API_ADMIN_06: DELETE /api/users/{id}](#56-api-admin-xóa-người-dùng)
   - [API_ADMIN_07: GET /api/admin/stats](#57-api-thống-kê-tổng-quan-dashboard-admin)
6. [Nhóm API Email (Utility / Test)](#6-nhóm-api-email)
   - [API_MAIL_01: POST /api/mail/test](#61-api-thử-nghiệm-gửi-email-smtp)
7. [Nhóm API Kho Đề thi (Exams & Subjects)](#7-nhóm-api-kho-đề-thi)
   - [API_EXAM_01: GET /api/subjects](#71-api-danh-sách-môn-học)
   - [API_EXAM_02: GET /api/exams](#72-api-danh-sách-đề-thi-có-lọc--phân-trang)
   - [API_EXAM_03: GET /api/exams/{id}](#73-api-chi-tiết-một-đề-thi)
   - [API_EXAM_04: POST /api/subjects](#74-api-admin-tạo-môn-học-mới)
   - [API_EXAM_05: PUT /api/subjects/{code}](#75-api-admin-cập-nhật-môn-học)
   - [API_EXAM_06: DELETE /api/subjects/{code}](#76-api-admin-xóa-môn-học)
   - [API_EXAM_07: POST /api/exams](#77-api-admin-tạo-đề-thi-mới)
   - [API_EXAM_08: PUT /api/exams/{id}](#78-api-admin-cập-nhật-đề-thi)
   - [API_EXAM_09: DELETE /api/exams/{id}](#79-api-admin-xóa-đề-thi)
   - [API_EXAM_10: POST /api/exams/{id}/questions/import](#710-api-admin-nhập-câu-hỏi-từ-excel)
   - [API_EXAM_11: POST /api/exams/questions/upload-image](#711-api-admin-tải-hình-ảnh-cho-câu-hỏi)
8. [Nhóm API Làm bài & Luyện tập (Practice & Attempts)](#8-nhóm-api-làm-bài--luyện-tập)
   - [API_PRACTICE_01: GET /api/exams/{id}/questions](#81-api-lấy-đề-bài-để-làm-ẩn-đáp-án)
   - [API_PRACTICE_02: POST /api/exams/{id}/submit](#82-api-nộp-bài-thi-chấm-điểm-tự-động)
   - [API_PRACTICE_03: GET /api/attempts/{attemptId}](#83-api-xem-lại-kết-quả-chi-tiết-lượt-làm)
   - [API_PRACTICE_04: GET /api/attempts/me](#84-api-lịch-sử-làm-bài-cá-nhân)
   - [API_PRACTICE_05: GET /api/attempts/me/stats](#85-api-thống-kê-luyện-tập-tổng-quan)
9. [Nhóm API Quản lý Chủ đề (Topics Management)](#9-nhóm-api-quản-lý-chủ-đề)
   - [API_TOPIC_01: GET /api/topics](#91-api-danh-sách-chủ-đề-theo-môn)
   - [API_TOPIC_02: POST /api/topics](#92-api-admin-tạo-chủ-đề-mới)
   - [API_TOPIC_03: PUT /api/topics/{id}](#93-api-admin-cập-nhật-chủ-đề)
   - [API_TOPIC_04: DELETE /api/topics/{id}](#94-api-admin-xóa-chủ-đề)
10. [Nhóm API Phân tích Học tập (Learning Analytics)](#10-nhóm-api-phân-tích-học-tập)
    - [API_ANALYTICS_01: GET /api/learning/analytics](#101-api-phân-tích-năng-lực-theo-môn)
    - [API_ANALYTICS_02: GET /api/learning/weak-topics](#102-api-danh-sách-chủ-đề-yếu)

---

## 1. QUY ƯỚC CẤU TRÚC RESPONSE

### Response Thành công (200 OK / 201 Created)
```json
{
  "success": true,
  "message": "Thông điệp thành công",
  "data": { ... }
}
```

### Response Lỗi Chuẩn (400, 401, 403, 404, 409, 413, 429, 500)
```json
{
  "status": 400,
  "message": "Thông điệp lỗi chính",
  "errors": {
    "tên_trường": "Chi tiết lỗi của trường"
  },
  "timestamp": "2026-10-09T00:51:00.000Z"
}
```
*Lưu ý: Nếu không phải lỗi kiểm tra dữ liệu đầu vào (Validation 400), trường `errors` sẽ mang giá trị `null`.*

---

## 2. NHÓM API KIỂM TRA HỆ THỐNG

### 2.1. API Kiểm tra trạng thái Server (Health Check)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_HEALTH_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/health` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào (Request Body)
*Không có Body.*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "API and database operating normally",
  "data": {
    "time": "2026-10-09T00:51:00.000Z"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **500** | Lỗi kết nối CSDL MySQL | `"Internal server error"` |

---

## 3. NHÓM API XÁC THỰC & TÀI KHOẢN

### 3.1. API Đăng ký Tài khoản

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_01` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/register` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "fullName": "Nguyễn Văn A",
  "email": "nguyenvana@gmail.com",
  "phone": "0912345678",
  "password": "123456password",
  "grade": 12
}
```

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Verification OTP code has been sent to your email. Please verify to complete registration.",
  "data": {
    "email": "nguyenvana@gmail.com",
    "expiresAt": "2026-10-09T01:06:00.000Z",
    "message": "Verification OTP code has been sent to your email. Please verify to complete account creation."
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Dữ liệu đầu vào sai quy định (Validation) | `"Dữ liệu không hợp lệ"` |
| **409** | Email đã được đăng ký trước đó | `"Email đã được sử dụng"` |
| **409** | Số điện thoại đã được đăng ký trước đó | `"Số điện thoại đã được sử dụng"` |
| **429** | Thử lại OTP quá nhanh (< 60 giây) | `"Vui lòng đợi 59 giây trước khi yêu cầu mã OTP mới."` |

---

### 3.2. API Xác thực OTP Hoàn tất Đăng ký

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_02` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/verify` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "email": "nguyenvana@gmail.com",
  "code": "123456"
}
```

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Email verification successful and account created.",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0912345678",
      "fullName": "Nguyễn Văn A",
      "avatarUrl": null,
      "birthDate": null,
      "gender": null,
      "grade": 12,
      "school": null,
      "province": null,
      "targetExam": "THPT",
      "role": "STUDENT",
      "createdAt": "2026-10-09T00:51:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "refreshToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "tokenType": "Bearer",
    "expiresIn": 86400
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Mã OTP không chính xác | `"Mã OTP xác thực không chính xác. Bạn còn 4 lần thử"` |
| **400** | Mã OTP đã hết hạn (sau 15 phút) | `"Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới"` |
| **400** | Nhập sai quá 5 lần | `"Mã OTP xác thực đã bị vô hiệu do 5 lần nhập sai. Vui lòng chờ hết thời gian chờ để yêu cầu mã mới"` |
| **409** | Email đã bị tài khoản khác đăng ký trong lúc chờ xác thực | `"Email đã được sử dụng bởi một tài khoản khác"` |
| **409** | Số điện thoại đã bị tài khoản khác đăng ký trong lúc chờ xác thực | `"Số điện thoại đã được sử dụng bởi một tài khoản khác"` |


---

### 3.3. API Gửi lại mã OTP Đăng ký

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_03` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/resend-code` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "email": "nguyenvana@gmail.com"
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Verification OTP code has been resent successfully.",
  "data": {
    "email": "nguyenvana@gmail.com",
    "expiresAt": "2026-10-09T01:10:00.000Z",
    "message": "Mã OTP xác minh đã được gửi lại đến email của bạn"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **404** | Email không có trong danh sách đăng ký tạm | `"No pending registration found for this email."` |
| **409** | Tài khoản đã được kích hoạt thành công | `"This account has already been verified and activated."` |
| **429** | Thử lại quá nhanh (< 60 giây) | `"Please wait 45 seconds before requesting a new OTP."` |

---

### 3.4. API Đăng nhập Hệ thống

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_04` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/login` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "identifier": "nguyenvana@gmail.com",
  "password": "123456password"
}
```
*(Có thể dùng số điện thoại: `"identifier": "0912345678"`)*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0912345678",
      "fullName": "Nguyễn Văn A",
      "avatarUrl": null,
      "birthDate": null,
      "gender": null,
      "grade": 12,
      "school": null,
      "province": null,
      "targetExam": "THPT",
      "role": "STUDENT",
      "createdAt": "2026-10-09T00:51:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "refreshToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "tokenType": "Bearer",
    "expiresIn": 86400
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Định dạng Email/SĐT sai quy định | `"Email không hợp lệ"` / `"Số điện thoại không hợp lệ"` |
| **401** | Sai tài khoản hoặc mật khẩu | `"Tài khoản hoặc mật khẩu không chính xác"` |
| **403** | Tài khoản bị vô hiệu hóa / khóa | `"Tài khoản đã bị khóa"` |

---

### 3.5. API Quên Mật khẩu (Gửi mã OTP)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_05` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/forgot-password` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "email": "nguyenvana@gmail.com"
}
```

#### 📤 Phản hồi thành công (200 OK)
*Cơ chế Bảo vệ chống Liệt kê Người dùng (User Enumeration Protection): Luôn trả về cùng một mã HTTP 200 và cấu trúc phản hồi dù email có tồn tại trong hệ thống hay không.*
```json
{
  "success": true,
  "message": "Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi đến hộp thư của bạn",
  "data": {
    "email": "nguyenvana@gmail.com",
    "message": "Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi đến hộp thư của bạn"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Sai định dạng email | `"Email không hợp lệ"` |
| **429** | Gửi quá nhiều yêu cầu từ một IP (> 5 lần / 15 phút) | `"Quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau 15 phút"` |

*(Lưu ý: Nếu cùng một email được yêu cầu liên tiếp trong vòng 60 giây, hệ thống âm thầm bỏ qua việc gửi lại mail để chống spam nhưng vẫn trả về 200 OK để ngăn chặn việc dò email tồn tại).*


---

### 3.6. API Đặt lại Mật khẩu

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_06` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/reset-password` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "email": "nguyenvana@gmail.com",
  "code": "654321",
  "newPassword": "newpassword123"
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Password has been reset successfully. Please log in with your new password.",
  "data": null
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Sai mã OTP reset | `"Invalid verification OTP code. You have 3 attempts remaining."` |
| **400** | Mật khẩu mới không đúng 6-64 ký tự | `"Mật khẩu mới phải từ 6 đến 64 ký tự"` |
| **400** | Mã OTP đã hết hạn hoặc bị hủy | `"Password reset code has expired. Please request a new code."` |

---

### 3.7. API Làm mới Access Token (Refresh Token)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_07` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/refresh` |
| **Quyền truy cập** | Public |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi..."
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "refreshToken": "eyJhbGciOiJIUzI1NiJ9.eyJqdGkiOi...",
    "tokenType": "Bearer",
    "expiresIn": 86400
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Refresh Token không hợp lệ hoặc đã hết hạn | `"Invalid refresh token"` / `"Refresh token expired"` |

---

### 3.8. API Đăng xuất

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_08` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/logout` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
- Tùy chọn (Optional):
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiJ9...",
  "allDevices": false
}
```
*Lưu ý:*
- Access Token hiện tại luôn được đưa vào danh sách thu hồi (`revoked_tokens` blacklist theo `jti`).
- Nếu truyền `refreshToken`: Hệ thống sẽ thu hồi đúng Refresh Token cụ thể của phiên đó (`refresh_tokens`).
- Nếu đặt `allDevices: true`: Hệ thống sẽ thu hồi toàn bộ Refresh Token của tài khoản (`revokeAllByUser`), đăng xuất người dùng khỏi mọi thiết bị.
- Nếu không truyền `refreshToken` và `allDevices: false`: Hệ thống chỉ thu hồi Access Token của phiên hiện tại, các phiên đăng nhập trên các thiết bị khác vẫn được duy trì bình thường.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đăng xuất thành công",
  "data": null
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Thiếu Token hoặc Token không hợp lệ | `"Access token is required"` / `"Invalid access token"` |
| **401** | Token đã bị đăng xuất/thu hồi | `"Token đã bị thu hồi hoặc đã đăng xuất"` |

---

### 3.9. API Đổi Mật khẩu

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_09` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/auth/change-password` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "currentPassword": "123456password",
  "newPassword": "newpassword123"
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đổi mật khẩu thành công",
  "data": null
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Mật khẩu hiện tại không đúng | `"Mật khẩu hiện tại không chính xác"` |
| **400** | Mật khẩu mới trùng mật khẩu hiện tại | `"Mật khẩu mới phải khác mật khẩu hiện tại"` |
| **400** | Mật khẩu mới không đủ 6-64 ký tự | `"Mật khẩu mới phải từ 6 đến 64 ký tự"` |

---

## 4. NHÓM API HỒ SƠ NGƯỜI DÙNG

### 4.1. API Xem Hồ sơ Cá nhân

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_USER_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/users/me` *(hoặc `/api/auth/me`)* |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (Request Body)
*Không có Body.*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0912345678",
      "fullName": "Nguyễn Văn A",
      "avatarUrl": "/uploads/avatars/550e8400-e29b-41d4-a716-446655440000.jpg",
      "birthDate": "2008-05-20",
      "gender": "MALE",
      "grade": 12,
      "school": "THPT Lê Quý Đôn",
      "province": "TP. Hồ Chí Minh",
      "targetExam": "THPT",
      "role": "STUDENT",
      "createdAt": "2026-10-09T00:51:00.000Z"
    }
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa gửi Token hoặc Token không hợp lệ | `"Access token is required"` / `"Invalid access token"` |
| **401** | Token đã bị thu hồi | `"Token đã bị thu hồi hoặc đã đăng xuất"` |

---

### 4.2. API Cập nhật Hồ sơ Cá nhân

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_USER_02` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/users/me` *(hoặc `/api/auth/me`)* |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "fullName": "Nguyễn Văn Anh",
  "phone": "0987654321",
  "birthDate": "2008-05-20",
  "gender": "MALE",
  "grade": 12,
  "school": "THPT Lê Quý Đôn",
  "province": "TP. Hồ Chí Minh",
  "targetExam": "THPT"
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0987654321",
      "fullName": "Nguyễn Văn Anh",
      "avatarUrl": "/uploads/avatars/550e8400-e29b-41d4-a716-446655440000.jpg",
      "birthDate": "2008-05-20",
      "gender": "MALE",
      "grade": 12,
      "school": "THPT Lê Quý Đôn",
      "province": "TP. Hồ Chí Minh",
      "targetExam": "THPT",
      "role": "STUDENT",
      "createdAt": "2026-10-09T00:51:00.000Z"
    }
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Lỗi Validation dữ liệu đầu vào | `"Dữ liệu không hợp lệ"` |
| **400** | Ngày sinh lớn hơn hoặc bằng ngày hiện tại | `"Ngày sinh phải là ngày trong quá khứ"` |
| **409** | Số điện thoại trùng với tài khoản khác | `"Số điện thoại đã được sử dụng"` |

---

### 4.3. API Tải lên Ảnh Đại diện (Avatar Upload)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_USER_03` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/users/me/avatar` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>`, `Content-Type: multipart/form-data` |

#### 📥 Dữ liệu đầu vào (Request Body)
- Dạng `form-data`:
  - `file`: `[Chọn file ảnh từ máy tính (JPEG, PNG, WEBP)]`

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Tải ảnh đại diện lên thành công",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0987654321",
      "fullName": "Nguyễn Văn Anh",
      "avatarUrl": "/uploads/avatars/e5b61f2a-7c98-4b1a-8219-9182b812a3f4.jpg",
      "birthDate": "2008-05-20",
      "gender": "MALE",
      "grade": 12,
      "school": "THPT Lê Quý Đôn",
      "province": "TP. Hồ Chí Minh",
      "targetExam": "THPT",
      "role": "STUDENT",
      "createdAt": "2026-10-09T00:51:00.000Z"
    }
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Không đính kèm file trong Request | `"Vui lòng chọn file ảnh để tải lên"` |
| **400** | Định dạng file không thuộc JPEG/PNG/WEBP | `"Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP)"` |
| **413** | Dung lượng file vượt quá 2MB | `"Ảnh tối đa 2MB"` |

---

## 5. NHÓM API QUẢN TRỊ VIÊN

### 5.1. API Lấy Danh sách Người dùng

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/users?page=1&limit=20&role=STUDENT&sortBy=createdAt&sortOrder=DESC` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `page`: Số trang (mặc định: `1`).
- `limit`: Số lượng bản ghi/trang (mặc định: `20`, tối đa: `100`).
- `role`: Lọc theo vai trò (`STUDENT` hoặc `ADMIN`).
- `keyword`: Tìm kiếm theo họ tên, email hoặc số điện thoại.
- `isActive`: Lọc theo trạng thái hoạt động (`true` hoặc `false`).
- `sortBy`: Trường cần sắp xếp. Hỗ trợ toàn bộ các trường: `id`, `fullName`, `email`, `phone`, `birthDate`, `gender`, `grade`, `school`, `province`, `targetExam`, `role`, `isActive`, `createdAt`, `updatedAt` (chấp nhận cả dạng camelCase lẫn snake_case). Mặc định: `id`.
- `sortOrder`: Thứ tự sắp xếp (`ASC` - tăng dần hoặc `DESC` - giảm dần, không phân biệt hoa thường). Mặc định: `DESC`.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [
      {
        "id": 1,
        "email": "nguyenvana@gmail.com",
        "phone": "0912345678",
        "fullName": "Nguyễn Văn A",
        "avatarUrl": null,
        "birthDate": null,
        "gender": null,
        "grade": 12,
        "school": null,
        "province": null,
        "targetExam": "THPT",
        "role": "STUDENT",
        "createdAt": "2026-10-09T00:51:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa đăng nhập / Token không hợp lệ | `"Access token is required"` |
| **403** | Tài khoản học sinh (`STUDENT`) cố truy cập | `"Forbidden"` |

---

### 5.2. API Admin Tạo Tài khoản Trực tiếp

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_02` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/users` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "fullName": "Giáo Viên 1",
  "email": "giaovien1@example.com",
  "password": "Password123",
  "role": "ADMIN"
}
```

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": 2,
      "email": "giaovien1@example.com",
      "phone": null,
      "fullName": "Giáo Viên 1",
      "avatarUrl": null,
      "birthDate": null,
      "gender": null,
      "grade": null,
      "school": null,
      "province": null,
      "targetExam": null,
      "role": "ADMIN",
      "createdAt": "2026-10-09T00:51:00.000Z"
    }
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **403** | Tài khoản không có quyền Admin | `"Forbidden"` |
| **409** | Email đã được sử dụng trước đó | `"Email is already in use"` |

---

### 5.3. API Admin Xem Chi tiết Người dùng

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_03` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/users/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "user": {
      "id": 1,
      "email": "nguyenvana@gmail.com",
      "phone": "0912345678",
      "fullName": "Nguyễn Văn A",
      "avatarUrl": null,
      "birthDate": "2008-05-20",
      "gender": "MALE",
      "grade": 12,
      "school": "THPT Lê Quý Đôn",
      "province": "TP. Hồ Chí Minh",
      "targetExam": "THPT",
      "role": "STUDENT",
      "isActive": true,
      "createdAt": "2026-10-09T00:51:00.000Z"
    }
  }
}
```

---

### 5.4. API Admin Cập nhật Thông tin Người dùng

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_04` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/users/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "fullName": "Nguyễn Văn A",
  "phone": "0912345678",
  "role": "ADMIN",
  "grade": 12,
  "isActive": true
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Cập nhật người dùng thành công",
  "data": {
    "user": { ... }
  }
}
```

---

### 5.5. API Admin Khóa/Mở Khóa Tài khoản

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_05` |
| **Phương thức** | `PATCH` |
| **Endpoint** | `/api/users/:id/status` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "isActive": false
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Cập nhật trạng thái tài khoản thành công",
  "data": {
    "isActive": false
  }
}
```

---

### 5.6. API Admin Xóa Người dùng

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_06` |
| **Phương thức** | `DELETE` |
| **Endpoint** | `/api/users/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Xoá người dùng thành công",
  "data": null
}
```

---

### 5.7. API Thống kê Tổng quan Dashboard Admin

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ADMIN_07` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/admin/stats` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "totalExams": 96,
    "totalAttempts": 125000,
    "bySubject": [
      { "code": "TOAN", "name": "Toán", "count": 12 },
      { "code": "ANH", "name": "Anh văn", "count": 12 }
    ]
  }
}
```

---

## 6. NHÓM API EMAIL

### 6.1. API Thử nghiệm Gửi Email SMTP

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_MAIL_01` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/mail/test` |
| **Quyền truy cập** | Public (Test Utility) |
| **Headers** | `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "to": "testuser@gmail.com",
  "subject": "Kiểm tra hệ thống gửi mail",
  "html": "<p>Đây là nội dung thử nghiệm email SMTP từ backend.</p>"
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Email sent successfully",
  "data": {
    "to": "testuser@gmail.com",
    "subject": "Kiểm tra hệ thống gửi mail"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Sai định dạng email nhận | `"Dữ liệu không hợp lệ"` |
| **500** | Lỗi cấu hình SMTP / Gmail App Password | `"Gửi mail không thành công: Invalid login..."` |

---

## 7. NHÓM API KHO ĐỀ THI

### 7.1. API Danh sách Môn học

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/subjects?sortBy=orderIndex&sortOrder=ASC` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `sortBy` *(tùy chọn)*: Trường cần sắp xếp. Hỗ trợ toàn bộ các trường: `orderIndex` / `order_index`, `code`, `name`, `hot` / `isHot` / `is_hot`, `examCount` / `exam_count`, `id`, `createdAt` / `created_at`. Mặc định: `orderIndex`.
- `sortOrder` *(tùy chọn)*: Thứ tự sắp xếp (`ASC` - tăng dần hoặc `DESC` - giảm dần). Mặc định: `ASC`.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "code": "TOAN",
      "name": "Toán",
      "examCount": 6,
      "hot": true
    },
    {
      "code": "ANH",
      "name": "Anh văn",
      "examCount": 6,
      "hot": true
    },
    {
      "code": "LY",
      "name": "Vật lý",
      "examCount": 6,
      "hot": false
    },
    {
      "code": "HOA",
      "name": "Hoá học",
      "examCount": 6,
      "hot": false
    },
    {
      "code": "SINH",
      "name": "Sinh học",
      "examCount": 6,
      "hot": false
    },
    {
      "code": "VAN",
      "name": "Ngữ văn",
      "examCount": 6,
      "hot": true
    },
    {
      "code": "SU",
      "name": "Lịch sử",
      "examCount": 6,
      "hot": false
    },
    {
      "code": "DIA",
      "name": "Địa lý",
      "examCount": 6,
      "hot": false
    }
  ]
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **500** | Lỗi truy vấn cơ sở dữ liệu MySQL | `"Internal server error"` |

---

### 7.2. API Danh sách Đề thi (Có lọc & Phân trang)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_02` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/exams?subject=TOAN&page=0&size=12&sortBy=createdAt&sortOrder=DESC` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `subject`: Mã môn học để lọc (ví dụ: `TOAN`, `ANH`...). Mặc định: tất cả.
- `grade`: Khối lớp (`10`, `11`, `12`). Mặc định: tất cả.
- `examType`: Loại kỳ thi (`THPT`, `DGNL_HCM`, `DGNL_HN`, `DGTD_BK`). Mặc định: tất cả.
- `keyword`: Từ khóa tìm kiếm theo tiêu đề đề thi.
- `page`: Số thứ tự trang, bắt đầu từ **`0`** (mặc định: `0`).
- `size`: Số lượng đề mỗi trang (mặc định: `12`).
- `sortBy`: Trường cần sắp xếp. Hỗ trợ toàn bộ các trường: `title`, `subjectCode` / `subject_code`, `subjectName` / `subject_name` / `subject`, `grade`, `examType` / `exam_type`, `durationMinutes` / `duration_minutes`, `totalScore` / `total_score`, `questionCount` / `question_count`, `attemptCount` / `attempt_count`, `isPublished` / `is_published`, `createdAt` / `created_at`, `updatedAt` / `updated_at`, `id`. Mặc định: `createdAt`.
- `sortOrder`: Thứ tự sắp xếp (`ASC` - tăng dần hoặc `DESC` - giảm dần, không phân biệt hoa thường). Mặc định: `DESC`.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [
      {
        "id": 1,
        "title": "Đề thi thử lớp 11 môn Toán - Đề số 01",
        "subjectCode": "TOAN",
        "subjectName": "Toán",
        "grade": 11,
        "examType": "THPT",
        "questionCount": 22,
        "durationMinutes": 90,
        "attemptCount": 438,
        "createdAt": "2026-10-12T08:28:36.000Z"
      }
    ],
    "page": 0,
    "size": 12,
    "totalItems": 6,
    "totalPages": 1
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **500** | Lỗi truy vấn CSDL | `"Internal server error"` |

---

### 7.3. API Chi tiết Một Đề thi

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_03` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/exams/:id` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào (URL Parameters)
- `:id`: ID của đề thi (số nguyên).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 1,
    "title": "Đề thi thử lớp 11 môn Toán - Đề số 01",
    "subjectCode": "TOAN",
    "subjectName": "Toán",
    "grade": 11,
    "examType": "THPT",
    "questionCount": 22,
    "durationMinutes": 90,
    "attemptCount": 438,
    "createdAt": "2026-10-12T08:28:36.000Z",
    "description": "Đề gồm 3 phần theo đúng cấu trúc đề minh hoạ của Bộ GD&ĐT: trắc nghiệm nhiều phương án, trắc nghiệm đúng/sai và trắc nghiệm trả lời ngắn. Làm bài, nộp bài và xem lời giải chi tiết ngay sau khi hoàn thành.",
    "totalScore": 10
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **404** | Đề thi không tồn tại trong hệ thống | `"Không tìm thấy đề thi"` |

---

### 7.4. API Admin Tạo Môn học Mới

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_04` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/subjects` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "code": "GDCD",
  "name": "Giáo dục kinh tế & pháp luật",
  "hot": false
}
```

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Tạo môn học thành công",
  "data": {
    "code": "GDCD",
    "name": "Giáo dục kinh tế & pháp luật",
    "examCount": 0,
    "hot": false
  }
}
```

---

### 7.5. API Admin Cập nhật Môn học

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_05` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/subjects/:code` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "name": "Giáo dục kinh tế và pháp luật",
  "hot": true
}
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Cập nhật môn học thành công",
  "data": {
    "code": "GDCD",
    "name": "Giáo dục kinh tế và pháp luật",
    "examCount": 0,
    "hot": true
  }
}
```

---

### 7.6. API Admin Xóa Môn học

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_06` |
| **Phương thức** | `DELETE` |
| **Endpoint** | `/api/subjects/:code` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đã xoá môn học",
  "data": null
}
```

---

### 7.7. API Admin Tạo Đề thi Mới

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_07` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/exams` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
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

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Tạo đề thi thành công",
  "data": {
    "id": 13,
    "title": "Đề thi thử tốt nghiệp THPT 2026 môn Vật lý - Đề 13",
    "subjectCode": "LY",
    "subjectName": "Vật lý",
    "grade": 12,
    "examType": "THPT",
    "questionCount": 22,
    "durationMinutes": 90,
    "attemptCount": 0,
    "createdAt": "2026-10-14T16:00:00.000Z"
  }
}
```

---

### 7.8. API Admin Cập nhật Đề thi

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_08` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/exams/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "title": "Đề thi thử tốt nghiệp THPT 2026 môn Vật lý - Đề 13 (Cập nhật)",
  "durationMinutes": 60,
  "isPublished": true
}
```
`isPublished` (tuỳ chọn, boolean): `false` = ẩn đề với học sinh, `true` = công khai lại.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Cập nhật đề thi thành công",
  "data": { ... }
}
```

---

### 7.8b. API Admin Ẩn / Công khai Đề thi

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Phương thức** | `PATCH` |
| **Endpoint** | `/api/exams/:id/visibility` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{ "isPublished": false }
```

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đã ẩn đề thi",
  "data": { "id": 12, "title": "...", "isPublished": false, "...": "các trường khác của ExamSummary" }
}
```
Đề bị ẩn không còn trong `GET /api/exams`; học sinh gọi `GET /api/exams/:id`, `/questions`, `/submit` sẽ nhận 404.
Lỗi: 400 khi thiếu hoặc sai kiểu `isPublished`, 404 khi không có đề.

Admin xem đề (kể cả đề ẩn) qua:
- `GET /api/exams/admin` — query giống `GET /api/exams`, thêm `status=published|hidden`.
- `GET /api/exams/:id/admin` — chi tiết một đề bất kể trạng thái.

---

### 7.9. API Admin Xóa Đề thi

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_09` |
| **Phương thức** | `DELETE` |
| **Endpoint** | `/api/exams/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đã xoá đề thi",
  "data": null
}
```

---

### 7.10. API Admin Nhập Câu hỏi từ Excel

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_10` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/exams/:id/questions/import` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📥 Dữ liệu đầu vào (Hỗ trợ 2 cách)

##### Cách 1: Upload trực tiếp file Excel (`multipart/form-data`) - Tiện dụng nhất trên Postman
- Chọn tab **Body** -> chọn **form-data**
- Thêm field:
  - Key: `file` (chọn kiểu **File** ở dropdown bên phải của key)
  - Value: Chọn file `.xlsx` trên máy tính (file mẫu gồm 3 sheet: `PhanI_TracNghiem`, `PhanII_DungSai`, `PhanIII_TraLoiNgan`).

##### Cách 2: Gửi cấu trúc JSON (`application/json`)
- Header: `Content-Type: application/json`
- Body (raw JSON): Hỗ trợ bọc trong object `source` hoặc gửi trực tiếp `{ "I": [...], "II": [...], "III": [...] }`.
- Mỗi câu hỏi hỗ trợ 2 trường nâng cao phục vụ phân tích năng lực AI:
  - `topicName` *(chuỗi)*: Tên chủ đề thuộc môn của đề thi (hệ thống sẽ tra `topic_id` tương ứng; nếu tên chủ đề chưa tồn tại trong môn này sẽ trả lỗi **400**).
  - `difficulty` *(chuỗi)*: Độ khó câu hỏi (`EASY` - Dễ, `MEDIUM` - Trung bình, `HARD` - Khó).

```json
{
  "I": [
    {
      "content": "Mệnh đề nào sau đây đúng?",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correct": 0,
      "topicName": "Hàm số bậc hai và đồ thị",
      "difficulty": "EASY"
    }
  ],
  "II": [
    {
      "content": "Nhận định nào sau đây đúng hoặc sai?",
      "statements": [
        { "text": "Ý a đúng", "correct": true },
        { "text": "Ý b sai", "correct": false },
        { "text": "Ý c sai", "correct": false },
        { "text": "Ý d đúng", "correct": true }
      ],
      "topicName": "Mũ và Lôgarit",
      "difficulty": "MEDIUM"
    }
  ],
  "III": [
    {
      "content": "Tính giá trị biểu thức...",
      "answer": "10",
      "topicName": "Hàm số bậc hai và đồ thị",
      "difficulty": "HARD"
    }
  ]
}
```

*Lưu ý:*
- Phần I gồm 12 câu, Phần II gồm 4 câu, Phần III gồm 6 câu (chuẩn 22 câu theo cấu trúc Bộ GD&ĐT 2025).
- Gọi API này sẽ **thay thế toàn bộ** câu hỏi cũ của đề bằng bộ câu hỏi mới gửi lên.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Nhập câu hỏi thành công",
  "data": {
    "imported": true,
    "questionCount": 22
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Không đủ số câu (12 câu Phần I, 4 câu Phần II, 6 câu Phần III) | `"Phần I cần đúng 12 câu, file hiện có ..."` |
| **400** | `topicName` không tồn tại trong môn học của đề thi | `"Chủ đề không tồn tại trong môn này: <Tên_chủ_đề>. Hãy tạo chủ đề trước tại trang Quản lý chủ đề."` |
| **400** | File Excel thiếu sheet hoặc sai định dạng | `"File Excel không hợp lệ"` |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **403** | Tài khoản không có quyền Admin | `"Access denied: insufficient permissions"` |
| **404** | Đề thi không tồn tại theo `:id` | `"Không tìm thấy đề thi"` |

---

### 7.11. API Admin Tải hình ảnh cho câu hỏi

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_EXAM_11` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/exams/questions/upload-image` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |
| **Content-Type** | `multipart/form-data` |

#### 📥 Dữ liệu đầu vào (Multipart Form-Data)
- `file`: File ảnh câu hỏi (định dạng: JPEG, PNG, WEBP, SVG, GIF; dung lượng tối đa 5MB).

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Tải ảnh câu hỏi thành công",
  "data": {
    "imageUrl": "/uploads/questions/q_7f8d689b-0dc2-4e08-9df5-6e4cb73f1a23.png"
  }
}
```

#### ❌ Phản hồi lỗi
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Không chọn file ảnh | `"Vui lòng chọn file ảnh để tải lên"` |
| **400** | Định dạng không được hỗ trợ | `"Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP, SVG, GIF)"` |
| **413** | File vượt quá 5MB | `"Ảnh câu hỏi tối đa 5MB"` |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` |
| **403** | Không phải tài khoản Admin | `"Access denied: insufficient permissions"` |

---

## 8. NHÓM API LÀM BÀI & LUYỆN TẬP

### 8.1. API Lấy Đề bài để Làm (Ẩn Đáp án)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_PRACTICE_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/exams/:id/questions` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (URL Parameters)
- `:id`: ID đề thi cần lấy danh sách câu hỏi.

#### 📤 Phản hồi thành công (200 OK)
*Cơ chế Bảo mật Chống gian lận: Toàn bộ đáp án đúng (`correctKey`, `correct`, `correctAnswer`) được ẩn hoàn toàn khỏi dữ liệu trả về cho client.*
```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "key": "I",
      "label": "Phần I. Câu trắc nghiệm nhiều phương án lựa chọn",
      "instruction": "Mỗi câu hỏi thí sinh chỉ chọn một phương án.",
      "type": "MCQ",
      "pointsPerQuestion": 0.25,
      "questions": [
        {
          "id": 1,
          "part": "I",
          "order": 1,
          "type": "MCQ",
          "content": "Mệnh đề toán học nào sau đây là mệnh đề sai?",
          "options": [
            { "key": "A", "text": "Số 2 là số nguyên." },
            { "key": "B", "text": "Số 2 là số hữu tỉ." },
            { "key": "C", "text": "Số 2 là số hữu tỉ dương." },
            { "key": "D", "text": "Số 2 không là số nguyên tố." }
          ]
        }
      ]
    },
    {
      "key": "II",
      "label": "Phần II. Câu trắc nghiệm đúng sai",
      "instruction": "Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.",
      "type": "TRUE_FALSE",
      "maxPointsPerQuestion": 1,
      "questions": [
        {
          "id": 13,
          "part": "II",
          "order": 1,
          "type": "TRUE_FALSE",
          "content": "Một cuộc thi bắn cung có 20 người tham gia...",
          "statements": [
            { "key": "a", "text": "Số người bắn trượt mục tiêu trong lần đầu tiên là 2." },
            { "key": "b", "text": "Số người bắn trượt mục tiêu trong lần bắn thứ hai là 6." },
            { "key": "c", "text": "Số người bắn trượt mục tiêu trong lần bắn thứ nhất và thứ hai nhiều nhất là 8." },
            { "key": "d", "text": "Số người bắn trúng mục tiêu trong cả ba lần bắn ít nhất là 3." }
          ]
        }
      ]
    },
    {
      "key": "III",
      "label": "Phần III. Câu trắc nghiệm trả lời ngắn",
      "instruction": "Thí sinh điền đáp án là một số vào ô trả lời.",
      "type": "SHORT_ANSWER",
      "pointsPerQuestion": 0.5,
      "questions": [
        {
          "id": 17,
          "part": "III",
          "order": 1,
          "type": "SHORT_ANSWER",
          "content": "Cho hình chữ nhật ABCD có AB = 4, AD = 6. Độ dài của vectơ u = vectơ AB + vectơ AC bằng bao nhiêu?"
        }
      ]
    }
  ]
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **404** | Đề thi không tồn tại | `"Không tìm thấy đề thi"` |

---

### 8.2. API Nộp bài thi (Chấm điểm Tự động)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_PRACTICE_02` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/exams/:id/submit` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
- `answers`: Bản đồ `{ [questionId]: câu_trả_lời }`:
  - `MCQ`: Chuỗi phương án lựa chọn (ví dụ: `"A"`, `"B"`, `"C"`, `"D"`).
  - `TRUE_FALSE`: Đối tượng 4 ý (ví dụ: `{"a": true, "b": false, "c": false, "d": true}`).
  - `SHORT_ANSWER`: Chuỗi đáp án dạng số (ví dụ: `"10"` hoặc `"3.5"`).
- `durationSeconds`: Thời gian làm bài thực tế (tính bằng giây).

```json
{
  "answers": {
    "1": "D",
    "2": "B",
    "13": { "a": true, "b": false, "c": false, "d": true },
    "17": "10"
  },
  "durationSeconds": 1200
}
```

#### Quy tắc Chấm điểm Chuẩn Bộ GD&ĐT 2025:
* **Phần I (MCQ):** 0.25đ / câu đúng.
* **Phần II (Đúng/Sai):** Chấm theo số lượng ý đúng trong từng câu (tối đa 1đ/câu):
  * Đúng 1 ý: `0.10đ`
  * Đúng 2 ý: `0.25đ`
  * Đúng 3 ý: `0.50đ`
  * Đúng 4 ý: `1.00đ`
* **Phần III (Trả lời ngắn):** 0.50đ / câu đúng (so sánh số thực float chuẩn hóa).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Nộp bài thi thành công",
  "data": {
    "attemptId": 1,
    "score": 2,
    "totalScore": 10
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Đề thi chưa cấu hình ngân hàng câu hỏi | `"Đề thi chưa có câu hỏi nào"` |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **404** | Đề thi không tồn tại | `"Không tìm thấy đề thi"` |

---

### 8.3. API Xem lại Kết quả Chi tiết Lượt làm

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_PRACTICE_03` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/attempts/:attemptId` |
| **Quyền truy cập** | Private (Chính chủ lượt làm hoặc Admin) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (URL Parameters)
- `:attemptId`: ID của lượt làm bài (lấy từ kết quả nộp bài hoặc lịch sử).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "attemptId": 1,
    "examId": 1,
    "examTitle": "Đề thi thử lớp 11 môn Toán - Đề số 01",
    "score": 2,
    "totalScore": 10,
    "correctCount": 4,
    "totalQuestions": 22,
    "durationSeconds": 1200,
    "submittedAt": "2026-10-12T15:40:02.000Z",
    "partScores": [
      {
        "key": "I",
        "label": "Phần I. Câu trắc nghiệm nhiều phương án lựa chọn",
        "earned": 0.5,
        "max": 3
      },
      {
        "key": "II",
        "label": "Phần II. Câu trắc nghiệm đúng sai",
        "earned": 1,
        "max": 4
      },
      {
        "key": "III",
        "label": "Phần III. Câu trắc nghiệm trả lời ngắn",
        "earned": 0.5,
        "max": 3
      }
    ],
    "parts": [
      {
        "key": "I",
        "label": "Phần I. Câu trắc nghiệm nhiều phương án lựa chọn",
        "type": "MCQ",
        "questions": [
          {
            "id": 1,
            "order": 1,
            "content": "Mệnh đề toán học nào sau đây là mệnh đề sai?",
            "isCorrect": true,
            "earnedPoints": 0.25,
            "maxPoints": 0.25,
            "options": [
              { "key": "A", "text": "Số 2 là số nguyên." },
              { "key": "B", "text": "Số 2 là số hữu tỉ." },
              { "key": "C", "text": "Số 2 là số hữu tỉ dương." },
              { "key": "D", "text": "Số 2 không là số nguyên tố." }
            ],
            "correctKey": "D",
            "selected": "D"
          }
        ]
      },
      {
        "key": "II",
        "label": "Phần II. Câu trắc nghiệm đúng sai",
        "type": "TRUE_FALSE",
        "questions": [
          {
            "id": 13,
            "order": 1,
            "content": "Một cuộc thi bắn cung có 20 người tham gia...",
            "isCorrect": true,
            "earnedPoints": 1,
            "maxPoints": 1,
            "statements": [
              { "key": "a", "text": "Số người bắn trượt mục tiêu trong lần đầu tiên là 2." },
              { "key": "b", "text": "Số người bắn trượt mục tiêu trong lần bắn thứ hai là 6." },
              { "key": "c", "text": "Số người bắn trượt mục tiêu trong lần bắn thứ nhất và thứ hai nhiều nhất là 8." },
              { "key": "d", "text": "Số người bắn trúng mục tiêu trong cả ba lần bắn ít nhất là 3." }
            ],
            "correct": { "a": true, "b": false, "c": false, "d": true },
            "selected": { "a": true, "b": false, "c": false, "d": true },
            "correctCount": 4
          }
        ]
      },
      {
        "key": "III",
        "label": "Phần III. Câu trắc nghiệm trả lời ngắn",
        "type": "SHORT_ANSWER",
        "questions": [
          {
            "id": 17,
            "order": 1,
            "content": "Cho hình chữ nhật ABCD có AB = 4, AD = 6. Độ dài của vectơ u = vectơ AB + vectơ AC bằng bao nhiêu?",
            "isCorrect": true,
            "earnedPoints": 0.5,
            "maxPoints": 0.5,
            "correctAnswer": "10",
            "selected": "10"
          }
        ]
      }
    ]
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **403** | Truy cập kết quả làm bài của học sinh khác | `"Bạn không có quyền xem kết quả bài làm này"` |
| **404** | Lượt thi không tồn tại | `"Không tìm thấy kết quả bài làm"` |

---

### 8.4. API Lịch sử Làm bài Cá nhân

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_PRACTICE_04` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/attempts/me` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `subject`: Lọc theo mã môn học (ví dụ: `TOAN`). Tùy chọn.
- `page`: Số trang, bắt đầu từ `0` (mặc định: `0`).
- `size`: Số bản ghi mỗi trang (mặc định: `10`).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [
      {
        "attemptId": 1,
        "examId": 1,
        "examTitle": "Đề thi thử lớp 11 môn Toán - Đề số 01",
        "subjectCode": "TOAN",
        "subjectName": "Toán",
        "examType": "THPT",
        "grade": 11,
        "score": 2,
        "totalScore": 10,
        "correctCount": 4,
        "totalQuestions": 22,
        "durationSeconds": 1200,
        "submittedAt": "2026-10-12T15:40:02.000Z"
      }
    ],
    "page": 0,
    "size": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |

---

### 8.5. API Thống kê Luyện tập Tổng quan

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_PRACTICE_05` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/attempts/me/stats` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (Request Body)
*Không có Body.*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "totalAttempts": 1,
    "avgPercent": 20,
    "bestPercent": 20,
    "bySubject": [
      {
        "subjectCode": "TOAN",
        "subjectName": "Toán",
        "count": 1
      }
    ]
  }
}
```
*(Nếu thí sinh chưa thực hiện bài thi nào, hệ thống trả về: `totalAttempts: 0, avgPercent: 0, bestPercent: 0, bySubject: []`)*

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |

---

## 9. NHÓM API QUẢN LÝ CHỦ ĐỀ

Chủ đề (Topic) phân loại kiến thức theo từng môn học, là nền tảng bắt buộc phục vụ tính năng AI (Topic Mastery, phát hiện lỗ hổng kiến thức, Recommendation Engine, lộ trình ôn thi cá nhân hóa).

---

### 9.1. API Danh sách Chủ đề theo Môn

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_TOPIC_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/topics?subject=TOAN&sortBy=name&sortOrder=ASC` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `subject` *(tùy chọn)*: Mã môn học (ví dụ: `TOAN`, `LY`, `HOA`, `SINH`, `VAN`, `ANH`, `SU`, `DIA`, `GDCD`). Nếu không truyền tham số này, API sẽ trả về tất cả chủ đề của mọi môn học.
- `sortBy` *(tùy chọn)*: Trường cần sắp xếp. Hỗ trợ toàn bộ các trường: `name`, `subjectCode` / `subject_code`, `id`, `createdAt` / `created_at`. Mặc định: `name` (nếu lọc theo môn) hoặc `subjectCode`.
- `sortOrder` *(tùy chọn)*: Thứ tự sắp xếp (`ASC` - tăng dần hoặc `DESC` - giảm dần). Mặc định: `ASC`.

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "id": 1,
      "subjectCode": "TOAN",
      "name": "Hàm số bậc hai và đồ thị"
    },
    {
      "id": 2,
      "subjectCode": "TOAN",
      "name": "Mũ và Lôgarit"
    }
  ]
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **500** | Lỗi truy vấn cơ sở dữ liệu MySQL | `"Internal server error"` |

---

### 9.2. API Admin Tạo Chủ đề Mới

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_TOPIC_02` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/topics` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào (Request Body)
```json
{
  "subjectCode": "TOAN",
  "name": "Mũ - Logarit"
}
```

#### 📤 Phản hồi thành công (201 Created)
```json
{
  "success": true,
  "message": "Tạo chủ đề thành công",
  "data": {
    "id": 113,
    "subjectCode": "TOAN",
    "name": "Mũ - Logarit"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Thiếu `subjectCode` hoặc `name` | `"Dữ liệu không hợp lệ"` (kèm chi tiết trong trường `errors`) |
| **400** | Môn học `subjectCode` không tồn tại trong hệ thống | `"Dữ liệu không hợp lệ"` (`errors: { "subjectCode": "Môn học không tồn tại" }`) |
| **400** | Trùng tên chủ đề trong cùng môn học | `"Dữ liệu không hợp lệ"` (`errors: { "name": "Chủ đề \"...\" đã tồn tại trong môn này" }`) |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **403** | Tài khoản không có vai trò Quản trị viên (`ADMIN`) | `"Access denied: insufficient permissions"` |

---

### 9.3. API Admin Cập nhật Chủ đề

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_TOPIC_03` |
| **Phương thức** | `PUT` |
| **Endpoint** | `/api/topics/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>`, `Content-Type: application/json` |

#### 📥 Dữ liệu đầu vào
- **URL Parameters**: `:id` (ID của chủ đề cần sửa, số nguyên > 0)
- **Request Body**:
```json
{
  "name": "Hàm số mũ và Hàm số lôgarit nâng cao"
}
```
*Lưu ý: Không cho phép đổi `subjectCode` (nếu gắn nhầm môn, hãy xoá chủ đề và tạo lại).*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Cập nhật chủ đề thành công",
  "data": {
    "id": 113,
    "subjectCode": "TOAN",
    "name": "Hàm số mũ và Hàm số lôgarit nâng cao"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Tên chủ đề để trống hoặc vượt quá 150 ký tự | `"Dữ liệu không hợp lệ"` |
| **400** | Tên chủ đề cập nhật bị trùng với chủ đề khác trong cùng môn | `"Dữ liệu không hợp lệ"` (`errors: { "name": "Chủ đề \"...\" đã tồn tại trong môn này" }`) |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **403** | Tài khoản không có vai trò Quản trị viên (`ADMIN`) | `"Access denied: insufficient permissions"` |
| **404** | Không tìm thấy chủ đề theo `id` | `"Không tìm thấy chủ đề"` |

---

### 9.4. API Admin Xóa Chủ đề

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_TOPIC_04` |
| **Phương thức** | `DELETE` |
| **Endpoint** | `/api/topics/:id` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📥 Dữ liệu đầu vào (URL Parameters)
- `:id`: ID của chủ đề cần xoá (số nguyên > 0).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "Đã xoá chủ đề",
  "data": null
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Đang có câu hỏi trong đề thi gắn với chủ đề này (chặn xoá) | `"Không thể xoá: còn X câu hỏi thuộc chủ đề này"` |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **403** | Tài khoản không có vai trò Quản trị viên (`ADMIN`) | `"Access denied: insufficient permissions"` |
| **404** | Không tìm thấy chủ đề theo `id` | `"Không tìm thấy chủ đề"` |

---

## 10. NHÓM API PHÂN TÍCH HỌC TẬP (LEARNING ANALYTICS)

Hệ thống phân tích năng lực học sinh (Topic Mastery, hiệu quả theo độ khó, phát hiện chủ đề yếu) dựa trên dữ liệu làm bài thi thực tế. Đánh giá theo mô hình Rule-based Tầng 1 (không dùng ML):
- `accuracy < 50%` $\rightarrow$ Level = `WEAK` (`levelLabel`: "Ưu tiên cao")
- `50% ≤ accuracy < 70%` $\rightarrow$ Level = `DEVELOPING` (`levelLabel`: "Cần củng cố")
- `accuracy ≥ 70%` $\rightarrow$ Level = `STRONG` (`levelLabel`: "Duy trì")

---

### 10.1. API Phân tích Năng lực theo Môn

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ANALYTICS_01` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/learning/analytics` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `subject` **(Bắt buộc)**: Mã môn học cần phân tích (ví dụ: `TOAN`, `LY`, `HOA`, `SINH`, `VAN`, `ANH`, `SU`, `DIA`, `GDCD`).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "subjectCode": "TOAN",
    "avgAccuracy": 58,
    "topicMastery": [
      {
        "topicId": 2,
        "topicName": "Mũ - Logarit",
        "accuracy": 37,
        "level": "WEAK",
        "levelLabel": "Ưu tiên cao"
      },
      {
        "topicId": 1,
        "topicName": "Hàm số bậc hai và đồ thị",
        "accuracy": 65,
        "level": "DEVELOPING",
        "levelLabel": "Cần củng cố"
      },
      {
        "topicId": 3,
        "topicName": "Nguyên hàm - Tích phân",
        "accuracy": 85,
        "level": "STRONG",
        "levelLabel": "Duy trì"
      }
    ],
    "difficultyPerformance": [
      { "difficulty": "EASY", "label": "Dễ", "accuracy": 82 },
      { "difficulty": "MEDIUM", "label": "Trung bình", "accuracy": 55 },
      { "difficulty": "HARD", "label": "Khó", "accuracy": 30 }
    ],
    "weakTopics": [
      {
        "topicId": 2,
        "topicName": "Mũ - Logarit",
        "accuracy": 37,
        "level": "WEAK",
        "levelLabel": "Ưu tiên cao"
      }
    ]
  }
}
```
*Lưu ý:*
- Chủ đề chưa có lượt làm bài nào sẽ tự động được bỏ qua (không trả `accuracy: 0` gây hiểu nhầm là học sinh yếu ở phần chưa học).
- Danh sách `topicMastery` và `weakTopics` được sắp xếp tăng dần theo `accuracy` (chủ đề yếu nhất luôn nằm ở đầu để ưu tiên cải thiện).

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Thiếu tham số truy vấn `subject` | `"Dữ liệu không hợp lệ"` (`errors: { "subject": "Vui lòng chọn môn học" }`) |
| **400** | Môn học `subject` không tồn tại trong hệ thống | `"Dữ liệu không hợp lệ"` (`errors: { "subject": "Môn học không tồn tại" }`) |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **500** | Lỗi truy vấn cơ sở dữ liệu MySQL | `"Internal server error"` |

---

### 10.2. API Danh sách Chủ đề Yếu

Bản rút gọn của `weakTopics`, tối ưu cho các widget trang chủ, gợi ý ôn tập nhanh mà không cần tải toàn bộ dữ liệu phân tích chi tiết.

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_ANALYTICS_02` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/learning/weak-topics` |
| **Quyền truy cập** | Private (Cần Access Token) |
| **Headers** | `Authorization: Bearer <accessToken>` |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `subject` **(Bắt buộc)**: Mã môn học cần lấy danh sách chủ đề yếu (ví dụ: `TOAN`).

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "topicId": 2,
      "topicName": "Mũ - Logarit",
      "accuracy": 37,
      "level": "WEAK",
      "levelLabel": "Ưu tiên cao"
    }
  ]
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **400** | Thiếu tham số truy vấn `subject` | `"Dữ liệu không hợp lệ"` (`errors: { "subject": "Vui lòng chọn môn học" }`) |
| **400** | Môn học `subject` không tồn tại trong hệ thống | `"Dữ liệu không hợp lệ"` (`errors: { "subject": "Môn học không tồn tại" }`) |
| **401** | Chưa đăng nhập hoặc Token hết hạn | `"Access token is required"` / `"Access token has expired"` |
| **500** | Lỗi truy vấn cơ sở dữ liệu MySQL | `"Internal server error"` |

---

## 🔑 GOOGLE OAUTH — HƯỚNG DẪN TEST TRÊN POSTMAN

> **Lưu ý quan trọng:** Google OAuth là flow **Browser Redirect** (Authorization Code Flow). Postman không thể hoàn toàn tự động hóa bước người dùng đăng nhập Google. Hãy dùng trình duyệt kết hợp Postman theo hướng dẫn dưới đây.

### 3.10. API Đăng nhập/Đăng ký bằng Google OAuth — Lấy URL

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_10` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/auth/google` |
| **Quyền truy cập** | Public (Không cần Token) |
| **Headers** | Không có |

#### 📥 Dữ liệu đầu vào
*Không có Body. Không có Query Parameters.*

#### 📤 Phản hồi thành công (200 OK)
```json
{
  "success": true,
  "message": "URL xác thực Google",
  "data": {
    "url": "https://accounts.google.com/o/oauth2/v2/auth?access_type=offline&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fuserinfo.profile%20...&prompt=select_account&response_type=code&client_id=245145336949-...&redirect_uri=http%3A%2F%2Flocalhost%3A8080%2Fapi%2Fauth%2Fgoogle%2Fcallback"
  }
}
```

#### ❌ Các trường hợp lỗi thường gặp
| Mã HTTP | Tình huống | Thông điệp phản hồi (`message`) |
|---|---|---|
| **500** | Thiếu biến môi trường `GOOGLE_CLIENT_ID` | `"Internal server error"` |

---

### 3.11. API Google OAuth Callback (Xử lý tự động)

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_11` |
| **Phương thức** | `GET` |
| **Endpoint** | `/api/auth/google/callback` |
| **Quyền truy cập** | Public — Do **Google** gọi tự động sau khi user đồng ý |
| **Headers** | Không có (Google tự gắn) |

#### 📥 Dữ liệu đầu vào (Query Parameters — do Google gắn tự động)
| Tham số | Ý nghĩa |
|---|---|
| `code` | Authorization code do Google cấp (dùng 1 lần, hết hạn sau ~10 phút) |
| `state` | (tùy chọn) Chuỗi random để chống CSRF |
| `error` | Nếu user từ chối: `access_denied` |

#### 📤 Hành vi thành công — Redirect 302 (One-Time Exchange Code Pattern)
Backend **không trả JSON** và **KHÔNG đưa token vào URL**, mà redirect trình duyệt về kèm mã xác thực 1 lần (`code`):
```
http://localhost:5173/auth/google/callback?code=a1b2c3d4e5f6...
```
- Mã `code` có độ dài 64 ký tự hex ngẫu nhiên, chỉ có hiệu lực trong **60 giây** và chỉ được dùng **duy nhất 1 lần**.
- Frontend nhận `code` từ URL query string và gọi ngay `POST /api/auth/google/exchange` để lấy JWT tokens trong body (xem [API_AUTH_12](#312-api-trao-đổi-mã-google-oauth-lấy-token)).
- Token hoàn toàn được bảo vệ, không bị lưu vào access logs, browser history hoặc rò rỉ qua Referer header.

#### ❌ Khi user từ chối hoặc lỗi — Redirect 302 về trang đăng nhập
```
http://localhost:5173/login?error=google_denied
```
(Nếu tài khoản bị khóa: redirect về `/login?error=account_locked`)

#### 🔄 Logic xử lý tài khoản (Backend tự động)
| Tình huống | Hành động |
|---|---|
| `google_id` đã tồn tại trong DB | Đăng nhập trực tiếp, cập nhật avatar nếu đổi |
| Email đã tồn tại nhưng chưa liên kết Google | Tự động liên kết `google_id`, đăng nhập |
| Tài khoản hoàn toàn mới | Tạo tài khoản mới (`password_hash = ''`), đăng nhập |
| Tài khoản bị khóa (`is_active = 0`) | Báo lỗi 403, redirect `/login?error=account_locked` |

---

### 3.12 API Trao đổi mã Google OAuth lấy Token

#### 📌 Bảng Thông tin chung
| Trường | Giá trị |
|---|---|
| **Mã API** | `API_AUTH_12` |
| **Phương thức** | `POST` |
| **Endpoint** | `/api/auth/google/exchange` |
| **Quyền truy cập** | Public — Dùng bởi Frontend sau khi nhận `code` từ redirect Google OAuth |
| **Rate Limit** | Chung theo `authLimiter` |

#### 📥 Request Body
```json
{
  "code": "a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890"
}
```

#### 📤 Response Body (200 OK)
```json
{
  "success": true,
  "message": "Đăng nhập Google thành công",
  "data": {
    "user": {
      "id": 1,
      "email": "user@gmail.com",
      "fullName": "Nguyen Van A",
      "role": "STUDENT",
      "avatarUrl": "https://lh3.googleusercontent.com/..."
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

#### ❌ Response Body Lỗi (400 Bad Request)
Khi mã không tồn tại, đã hết hạn (> 60 giây), hoặc đã bị sử dụng:
```json
{
  "success": false,
  "message": "Mã xác thực Google không hợp lệ hoặc đã hết hạn"
}
```

---

## 🧪 HƯỚNG DẪN TEST GOOGLE OAUTH TRÊN POSTMAN

### Bước 1 — Lấy URL xác thực Google

1. Mở **Postman**, tạo request mới:
   - **Method:** `GET`
   - **URL:** `http://localhost:8080/api/auth/google`
2. Nhấn **Send**.
3. Copy giá trị `data.url` từ response JSON.

```json
{
  "success": true,
  "data": {
    "url": "https://accounts.google.com/o/oauth2/v2/auth?..."
  }
}
```

---

### Bước 2 — Dùng trình duyệt để đăng nhập Google

1. Mở **trình duyệt** (Chrome/Firefox) và **dán URL** vừa copy vào thanh địa chỉ.
2. Đăng nhập bằng tài khoản Google của bạn và nhấn **Cho phép (Allow)**.
3. Google sẽ redirect về:
   ```
   http://localhost:5173/auth/google/callback?accessToken=eyJ...&refreshToken=eyJ...&tokenType=Bearer&expiresIn=900
   ```
   *(Nếu frontend chưa chạy, trình duyệt sẽ báo lỗi kết nối — điều đó là bình thường)*
4. **Copy toàn bộ URL** trên thanh địa chỉ của trình duyệt.

---

### Bước 3 — Trích xuất Token từ URL

Từ URL redirect, trích ra các tham số:

| Tham số | Ví dụ giá trị |
|---|---|
| `accessToken` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `refreshToken` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `tokenType` | `Bearer` |
| `expiresIn` | `900` |

> **Mẹo nhanh:** Dán URL vào ô tìm kiếm của trình duyệt hoặc dùng công cụ online như [urlencoder.org](https://www.urlencoder.org/) để decode và đọc rõ từng param.

---

### Bước 4 — Dùng Token để gọi API được bảo vệ

1. Trong Postman, tạo request mới:
   - **Method:** `GET`
   - **URL:** `http://localhost:8080/api/auth/me`
2. Tab **Headers**, thêm:
   - `Authorization`: `Bearer <accessToken_vừa_lấy>`
3. Nhấn **Send** → Nhận thông tin profile người dùng.

**Response mẫu:**
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "user": {
      "id": 42,
      "email": "user@gmail.com",
      "fullName": "Nguyễn Văn A",
      "avatarUrl": "https://lh3.googleusercontent.com/a/...",
      "phone": null,
      "role": "STUDENT",
      "createdAt": "2026-10-14T09:55:00.000Z"
    }
  }
}
```

---

### Bước 5 — Lưu Token vào Postman Environment (Nâng cao)

Để tiện hơn, bạn có thể lưu token vào **Postman Environment Variable**:

1. Vào **Environments** → Tạo env `THPT_AI_LOCAL`.
2. Thêm biến:
   - `BASE_URL` = `http://localhost:8080`
   - `ACCESS_TOKEN` = *(để trống, điền sau)*
3. Sau Bước 3, điền `accessToken` vào biến `ACCESS_TOKEN`.
4. Dùng `{{ACCESS_TOKEN}}` trong header Authorization của mọi request.

---

### ⚠️ Những điều cần lưu ý khi test Google OAuth

| Vấn đề | Giải thích & Cách xử lý |
|---|---|
| URL callback báo lỗi kết nối | Bình thường nếu frontend chưa chạy. Copy URL và đọc token thủ công. |
| `code` trong URL đã hết hạn | Google code chỉ dùng được **1 lần** trong ~10 phút. Phải lấy URL mới. |
| `redirect_uri_mismatch` từ Google | Đảm bảo `GOOGLE_CALLBACK_URL` trong `.env` khớp với Authorized redirect URI trong Google Cloud Console. |
| Tài khoản mới không có `phone` | Bình thường — tài khoản Google không bắt buộc phone, user tự cập nhật sau. |
| `password_hash` là chuỗi rỗng | Tài khoản OAuth không có mật khẩu. Dùng `forgot-password` để đặt mật khẩu nếu muốn. |

