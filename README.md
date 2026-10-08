# DOL THPT – Đăng nhập / Đăng ký / Đăng xuất / Hồ sơ

| Thư mục | Công nghệ | Cổng |
|---|---|---|
| `backend/` | Spring Boot 3.3, Spring Data JPA, Spring Security, JWT (jjwt) | 8080 |
| `frontend/` | React 18 + Vite, React Router, Axios | 5173 |
| `ai-service/` | Python FastAPI (xác thực cùng JWT) | 8000 |

## Chạy

```bash
# 1. MySQL dùng chung trên server của nhóm: copy backend/.env.example thành backend/.env
#    rồi điền DB_HOST, DB_USERNAME, DB_PASSWORD (file .env không đưa lên git)

# 2. Backend
cd backend && mvn spring-boot:run

# 3. Frontend
cd frontend && npm install && npm run dev      # http://localhost:5173

# 4. AI service (tuỳ chọn)
cd ai-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
```

Test backend (dùng H2, không cần MySQL): `cd backend && mvn test`

## API

| Method | URL | Auth | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | | Đăng ký, trả về token |
| POST | `/api/auth/login` | | Đăng nhập bằng email **hoặc** số điện thoại |
| POST | `/api/auth/logout` | ✔ | Đăng xuất: thu hồi token (blacklist theo `jti`) |
| GET | `/api/auth/me` | ✔ | Người dùng hiện tại |
| GET / PUT | `/api/users/me` | ✔ | Xem / cập nhật hồ sơ |
| PUT | `/api/users/me/password` | ✔ | Đổi mật khẩu |
| POST | `/api/users/me/avatar` | ✔ | Upload ảnh đại diện (multipart `file`, ≤ 2MB) |

Header: `Authorization: Bearer <accessToken>`

## Ghi chú

- `JWT_SECRET` (Base64) phải giống nhau giữa backend và ai-service. Đổi secret mặc định trước khi deploy.
- Đăng xuất lưu `jti` vào bảng `revoked_tokens`; bản ghi hết hạn được dọn mỗi giờ.
  ai-service hiện chỉ kiểm tra chữ ký + hạn token, chưa kiểm tra blacklist.
