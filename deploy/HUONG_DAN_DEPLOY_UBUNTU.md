# Hướng dẫn triển khai Ôn Thi THPT lên Ubuntu (22.04 / 24.04)

Kiến trúc khi chạy thật:

```
Trình duyệt ──HTTPS──▶ nginx (80/443)
                        ├─ /            → file tĩnh frontend/dist (React SPA)
                        ├─ /api/*       → backend Node (127.0.0.1:4000, chạy bằng PM2)
                        └─ /uploads/*   → backend Node (ảnh avatar, ảnh câu hỏi)
backend Node ──▶ MySQL (cùng máy hoặc MySQL cloud)
```

Frontend và API dùng **chung một domain** nên không cần cấu hình CORS phức tạp, frontend build với `VITE_API_URL` để trống.

File cấu hình đi kèm trong thư mục `deploy/`:

| File | Dùng cho |
|---|---|
| `deploy/nginx/dolthpt.conf` | Cấu hình site nginx |
| `deploy/ecosystem.config.cjs` | Cấu hình PM2 chạy backend |

Trong hướng dẫn, dự án đặt tại `/var/www/dolthpt` và domain là `your-domain.com`, hãy thay bằng giá trị thật của bạn.

---

## 1. Chuẩn bị server

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential nginx ufw
```

Mở tường lửa: chỉ cho SSH và web, **không mở cổng 4000** (backend chỉ nhận request qua nginx).

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

## 2. Cài Node.js 20 và PM2

Dự án dùng Node 20 (xem `backend/.nvmrc`).

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # v20.x
sudo npm install -g pm2
```

## 3. Cài MySQL (bỏ qua nếu dùng MySQL cloud như Aiven, Railway...)

```bash
sudo apt install -y mysql-server
sudo systemctl enable --now mysql
sudo mysql_secure_installation
```

Tạo user riêng cho ứng dụng (đổi mật khẩu):

```bash
sudo mysql
```

```sql
CREATE USER 'dolthpt'@'localhost' IDENTIFIED BY 'MatKhauManh@2026';
GRANT ALL PRIVILEGES ON nhom05_thpt_ai.* TO 'dolthpt'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

> Không cần tạo database trước: lệnh `npm run db:init` ở bước 5 sẽ tự tạo database, các bảng và tài khoản admin.

## 4. Lấy mã nguồn

```bash
sudo mkdir -p /var/www/dolthpt
sudo chown -R $USER:$USER /var/www/dolthpt
git clone https://github.com/tuongvy2210/luyenthithpt.git /var/www/dolthpt
cd /var/www/dolthpt
```

## 5. Backend

### 5.1. Tạo file `.env`

```bash
cd /var/www/dolthpt/backend
cp .env.example .env
nano .env
```

Các biến **phải đổi** khi chạy thật:

```dotenv
NODE_ENV=production
PORT=4000          # phải khớp với upstream trong deploy/nginx/dolthpt.conf
# Domain đầu tiên cũng là nơi backend redirect về sau khi đăng nhập Google
CORS_ORIGIN=https://your-domain.com
# Bắt buộc khi chạy sau nginx để rate limit tính đúng IP người dùng
TRUST_PROXY=1

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=dolthpt
DB_PASSWORD="MatKhauManh@2026"
DB_NAME=nhom05_thpt_ai
DB_SSL=false

# Tạo 2 chuỗi khác nhau bằng:
# node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...

ADMIN_EMAIL=admin@your-domain.com
ADMIN_PASSWORD=...   # đặt mật khẩu mạnh, khác mặc định

GOOGLE_CALLBACK_URL=https://your-domain.com/api/auth/google/callback
```

Điền thêm SMTP (gửi OTP), `GOOGLE_CLIENT_ID/SECRET`, `OPENAI_API_KEY` (tùy chọn) như khi chạy local.

Bảo vệ file `.env`:

```bash
chmod 600 .env
```

### 5.2. Cài thư viện, build, khởi tạo database

```bash
cd /var/www/dolthpt/backend
npm ci            # cài cả devDependencies vì cần TypeScript để build và tsx để chạy db:init
npm run build     # sinh ra thư mục dist/
npm run db:init   # tạo database + bảng + tài khoản admin (chạy lại nhiều lần vẫn an toàn)
```

Thư mục lưu ảnh upload phải tồn tại và ghi được:

```bash
mkdir -p public/uploads/avatars public/uploads/questions
```

### 5.3. Chạy backend bằng PM2

```bash
cd /var/www/dolthpt
pm2 start deploy/ecosystem.config.cjs
pm2 logs dolthpt-backend --lines 50   # phải thấy "Đã kết nối MySQL" và "Server chạy tại ..."
curl http://127.0.0.1:4000/api/health
```

Cho PM2 tự chạy lại khi server khởi động lại:

```bash
pm2 save
pm2 startup systemd   # chạy đúng câu lệnh sudo mà PM2 in ra
```

## 6. Frontend

```bash
cd /var/www/dolthpt/frontend
npm ci
npm run build     # sinh ra frontend/dist/
```

`VITE_API_URL` để trống, frontend sẽ gọi `/api/...` trên cùng domain và nginx chuyển tiếp sang backend.

Cho nginx (user `www-data`) đọc được thư mục build:

```bash
chmod o+x /var/www /var/www/dolthpt /var/www/dolthpt/frontend
chmod -R o+rX /var/www/dolthpt/frontend/dist
```

## 7. Cấu hình nginx

```bash
sudo cp /var/www/dolthpt/deploy/nginx/dolthpt.conf /etc/nginx/sites-available/dolthpt.conf
sudo nano /etc/nginx/sites-available/dolthpt.conf     # thay your-domain.com
sudo ln -s /etc/nginx/sites-available/dolthpt.conf /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

Chưa có domain? Đặt `server_name _;` và truy cập bằng `http://<IP-server>` (khi đó `CORS_ORIGIN` và `GOOGLE_CALLBACK_URL` cũng dùng `http://<IP-server>`).

## 8. Bật HTTPS (Let's Encrypt)

Trỏ bản ghi DNS `A` của domain về IP server trước, sau đó:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
sudo certbot renew --dry-run    # kiểm tra tự gia hạn
```

Certbot tự thêm khối `listen 443 ssl` và chuyển hướng HTTP sang HTTPS vào file nginx.

## 9. Cập nhật Google OAuth

Trong Google Cloud Console → APIs & Services → Credentials → OAuth client:

- **Authorized JavaScript origins**: `https://your-domain.com`
- **Authorized redirect URIs**: `https://your-domain.com/api/auth/google/callback`

## 10. Kiểm tra

```bash
curl -I https://your-domain.com                 # 200, trả về index.html
curl https://your-domain.com/api/health         # JSON trạng thái backend
curl -I https://your-domain.com/exams           # 200 (SPA fallback, không bị 404)
```

Mở trình duyệt: đăng nhập admin, tải ảnh câu hỏi, đăng nhập Google, sinh lộ trình.

---

## Cập nhật phiên bản mới

```bash
cd /var/www/dolthpt
git pull

cd backend
npm ci
npm run build
npm run db:init          # nếu schema có thay đổi
pm2 restart dolthpt-backend

cd ../frontend
npm ci
npm run build            # nginx phục vụ ngay bản mới, không cần reload
```

## Lệnh hay dùng

| Việc | Lệnh |
|---|---|
| Xem log backend | `pm2 logs dolthpt-backend` |
| Trạng thái tiến trình | `pm2 status` |
| Khởi động lại backend | `pm2 restart dolthpt-backend` |
| Log lỗi nginx | `sudo tail -f /var/log/nginx/error.log` |
| Kiểm tra cấu hình nginx | `sudo nginx -t` |
| Sao lưu database | `mysqldump -u dolthpt -p nhom05_thpt_ai > backup_$(date +%F).sql` |

## Xử lý sự cố

| Triệu chứng | Nguyên nhân thường gặp |
|---|---|
| `502 Bad Gateway` | Backend chưa chạy hoặc crash: `pm2 logs dolthpt-backend` |
| Backend thoát ngay, báo thiếu biến môi trường | Thiếu biến trong `backend/.env` (DB, JWT, GOOGLE_*) |
| `Database chưa tồn tại` | Chưa chạy `npm run db:init` |
| Vào `/login` hoặc F5 ở trang con bị 404 | Thiếu `try_files ... /index.html` trong nginx |
| `413 Request Entity Too Large` khi upload | Tăng `client_max_body_size` trong nginx |
| `403 CORS policy violation` | `CORS_ORIGIN` không khớp chính xác domain (kể cả `https://`, có/không `www`) |
| Đăng nhập Google redirect về localhost | `CORS_ORIGIN` sai thứ tự: domain thật phải đứng đầu |
| Mọi người bị khóa đăng nhập cùng lúc vì "quá nhiều yêu cầu" | Chưa đặt `TRUST_PROXY=1` |
| Ảnh upload mất sau khi deploy lại | Không xóa thư mục `backend/public/uploads` khi cập nhật |
| Sinh lộ trình bị `504 Gateway Timeout` | Tăng `proxy_read_timeout` hoặc giảm `LLM_TIMEOUT_MS` |
