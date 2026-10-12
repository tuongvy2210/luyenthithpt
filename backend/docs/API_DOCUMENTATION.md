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
4. [Nhóm API Hồ sơ Người dùng (User Profile & Avatar)](#4-nhóm-api-hồ-sơ-người-dùng)
   - [API_USER_01: GET /api/users/me](#41-api-xem-hồ-sơ-cá-nhân)
   - [API_USER_02: PUT /api/users/me](#42-api-cập-nhật-hồ-sơ-cá-nhân)
   - [API_USER_03: POST /api/users/me/avatar](#43-api-tải-lên-ảnh-đại-diện-avatar-upload)
5. [Nhóm API Quản trị viên (Admin Management)](#5-nhóm-api-quản-trị-viên)
   - [API_ADMIN_01: GET /api/users](#51-api-lấy-danh-sách-người-dùng)
   - [API_ADMIN_02: POST /api/users](#52-api-admin-tạo-tài-khoản-trực-tiếp)
6. [Nhóm API Email (Utility / Test)](#6-nhóm-api-email)
   - [API_MAIL_01: POST /api/mail/test](#61-api-thử-nghiệm-gửi-email-smtp)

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
| **Endpoint** | `/api/users?page=1&limit=20&role=STUDENT` |
| **Quyền truy cập** | Admin (`ADMIN`) |
| **Headers** | `Authorization: Bearer <accessToken_của_admin>` |

#### 📥 Dữ liệu đầu vào (Query Parameters)
- `page`: Số trang (mặc định: `1`)
- `limit`: Số lượng bản ghi/trang (mặc định: `20`)
- `role`: Lọc theo vai trò (`STUDENT` hoặc `ADMIN`)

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
