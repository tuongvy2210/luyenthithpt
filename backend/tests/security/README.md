# Hướng dẫn Kiểm thử Bảo mật Tự động (OWASP API Security)

Thư mục này chứa bộ kiểm thử bảo mật tự động cho Backend Ôn Thi THPT theo chuẩn **OWASP API Security Top 10 (2023)**, kết hợp kiểm tra phân quyền (RBAC, IDOR/BOLA, Mass Assignment), xác thực JWT, chống tiêm (SQLi/XSS), kiểm soát tải lên, quét lỗ hổng thư viện (`npm audit --omit=dev`) và chống Brute-Force (Rate Limiting).

```text
backend/tests/security/
├── README.md                    # Tài liệu hướng dẫn này
├── security-audit.cjs           # 18 hạng mục kiểm thử bảo mật (SEC-01 → SEC-18)
├── run-gitleaks.cjs             # Runner quét rò rỉ secret trong lịch sử Git bằng Gitleaks
└── reports/                     # Thư mục xuất kết quả (bỏ qua trên Git)
    ├── security-report.html     # Báo cáo HTML trực quan (PASS/FAIL/WARN/SKIP)
    ├── security-summary.json    # Dữ liệu tổng hợp JSON
    ├── gitleaks-report.html     # Báo cáo HTML quét secret (Gitleaks)
    └── gitleaks-report.json     # Dữ liệu chi tiết JSON của Gitleaks
```

---

## 1. Yêu cầu trước khi chạy

- **Node.js `>= 18.0.0`** (có sẵn `fetch`, `FormData`, `AbortSignal.timeout`).
- Backend đang chạy trên `http://localhost:8080` (`cd backend && npm run dev`).
- File `backend/.env` đã có `ADMIN_EMAIL`, `ADMIN_PASSWORD` và `JWT_ACCESS_SECRET` để chạy đầy đủ các check có xác thực (nếu thiếu, các check cần token sẽ tự động chuyển sang trạng thái `SKIP` thay vì `PASS` giả).

---

## 2. Cách chạy kiểm thử

```bash
# Nếu đang ở thư mục backend/
npm run test:security

# Hoặc chạy từ thư mục gốc (luyenthithpt/)
npm --prefix backend run test:security
```

Sau khi chạy xong, mở file `backend/tests/security/reports/security-report.html` bằng trình duyệt để xem bảng kết quả chi tiết và chụp ảnh đưa vào báo cáo.

### Biến môi trường tuỳ chọn

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:8080` | Địa chỉ backend cần kiểm thử |
| `SEC_SKIP_RATE_LIMIT` | `0` | Đặt `1` để bỏ qua `SEC-18` (tránh khoá IP 15 phút khi đang test liên tục) |
| `SEC_AUDIT_FAIL_ON` | `critical` | Ngưỡng fail của `SEC-16` (`critical` hoặc `high`) |
| `SEC_STRICT` | `0` | Đặt `1` để coi cả `WARN` là `FAIL` |
| `SEC_ALLOW_REMOTE` | `0` | Mặc định chỉ cho chạy trên `localhost` để tránh tác dụng phụ lên server thật |

Ví dụ chạy lại nhanh không khoá IP (PowerShell):

```powershell
$env:SEC_SKIP_RATE_LIMIT="1"; npm --prefix backend run test:security
```

---

## 3. Danh sách 18 hạng mục kiểm thử (`SEC-01` → `SEC-18`)

| Mã | Nhóm OWASP | Nội dung kiểm thử |
| --- | --- | --- |
| `SEC-01` | API8 Security Misconfiguration | Security Headers (Helmet: `nosniff`, anti-clickjacking, `CSP`, `Referrer-Policy`, ẩn `X-Powered-By`) |
| `SEC-02` | API8 Security Misconfiguration | Chính sách CORS (origin hợp lệ được phép, origin lạ & `null` bị từ chối, cả request thường & preflight `OPTIONS`) |
| `SEC-03` | API2 Broken Authentication | 8 endpoint bảo vệ & scheme `Basic` đều trả HTTP `401` khi thiếu/sai token |
| `SEC-04` | API2 Broken Authentication | JWT: chữ ký giả, `alg=none` (mọi biến thể hoa/thường), token hết hạn, `HS512` confusion, sửa payload, dùng refresh token thay access token |
| `SEC-05` | API5 Broken Function Level Auth | Phân quyền RBAC: học sinh gọi 11 API quản trị đều trả `403` (admin vẫn gọi được `200`) |
| `SEC-06` | API1 Broken Object Level Auth | Chống IDOR/BOLA: học sinh B xem kết quả bài thi (`/api/attempts/:id`) của học sinh A bị `403`, không lộ trong `/api/attempts/me` |
| `SEC-07` | API3 BOPLA | Chống Mass Assignment: gửi `role: "ADMIN"`, `isActive: false`, `email`, `id` qua `PUT /api/users/me` bị bỏ qua |
| `SEC-08` | API3 Business Logic | Toàn vẹn bài thi: `/api/exams/:id/questions` không lộ đáp án/lời giải trước khi nộp; điểm do server tự chấm (bỏ qua `score=10` client gửi) |
| `SEC-09` | API2 Broken Authentication | Chống User Enumeration: đăng nhập sai mật khẩu của email tồn tại vs không tồn tại trả cùng mã `401`, cùng thông báo và chênh lệch thời gian `< 400ms` |
| `SEC-10` | API8 Injection | Chống SQL Injection: kiểm tra boolean-based, UNION error-based và time-based (`SLEEP(3)`) trên 12 điểm tiêm (`keyword`, `subject`, `examType`, `sortBy`, `sortOrder`, `page`, `size`...) |
| `SEC-11` | API8 Security Misconfiguration | Xử lý lỗi: JSON hỏng, 404, ID sai kiểu/quá lớn, Content-Type sai đều trả `400`/`404` sạch, không lộ stack trace hay lỗi SQL |
| `SEC-12` | API8 Injection | Dữ liệu độc hại: chặn `<script>` ở login & đảm bảo payload lưu trữ chỉ trả dạng `application/json` kèm `nosniff` |
| `SEC-13` | API8 Security Misconfiguration | Chống Path Traversal & lộ file nhạy cảm: gửi raw HTTP (`http.request`, không bị `fetch` chuẩn hoá) với 12 payload `%2e%2e`, double-encode, `/.env`, `/.git/config` |
| `SEC-14` | API8 Security Misconfiguration | Chặn phương thức `TRACE` và 8 thao tác ghi không xác thực |
| `SEC-15` | API4 Resource Consumption | Upload avatar: chặn `text/html`, đuôi `.php` giả MIME ảnh, SVG XSS, file `> 2MB`, thiếu file, upload ẩn danh |
| `SEC-16` | API9 Vulnerable Components | Quét lỗ hổng thư viện production (`npm audit --omit=dev --json`), phân biệt rõ lỗi mạng (FAIL) với không có lỗ hổng |
| `SEC-17` | API8 Injection (XSS) | Phân tích tĩnh `frontend/src`: phát hiện `dangerouslySetInnerHTML`/`innerHTML` thiếu escape/sanitize |
| `SEC-18` | API4 Resource Consumption | Chống Brute-Force bằng Rate Limiter (chạy cuối cùng): xác minh HTTP `429` trên login, admin login và quên mật khẩu theo header `RateLimit-Limit` |

---

## 4. Quét rò rỉ Secret bằng Gitleaks (`test:secrets`)

### Cài đặt Gitleaks (chỉ làm 1 lần – không cần Docker)

- **Windows (PowerShell, không cần quyền Admin):**
  ```powershell
  $ProgressPreference = 'SilentlyContinue'
  $dir = "$env:LOCALAPPDATA\Programs\gitleaks"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $zip = "$env:TEMP\gitleaks.zip"
  curl.exe -fL 'https://github.com/gitleaks/gitleaks/releases/download/v8.24.2/gitleaks_8.24.2_windows_x64.zip' -o $zip
  Expand-Archive -Path $zip -DestinationPath "$env:TEMP\gitleaks_ext" -Force
  $exe = Get-ChildItem "$env:TEMP\gitleaks_ext" -Recurse -Filter gitleaks.exe | Select-Object -First 1
  Copy-Item $exe.FullName "$dir\gitleaks.exe" -Force
  Remove-Item $zip, "$env:TEMP\gitleaks_ext" -Recurse -Force
  & "$dir\gitleaks.exe" version
  ```
- **macOS:** `brew install gitleaks`

### Chạy quét secret toàn bộ lịch sử Git

```bash
# Không cần bật backend
npm --prefix backend run test:secrets
```

Báo cáo đã ẩn giá trị nhạy cảm (`--redact`) được xuất tại `backend/tests/security/reports/gitleaks-report.html` và `gitleaks-report.json`.

---

## 5. Lưu ý về tác dụng phụ & phạm vi

- **Tài khoản tạm:** Script tạo 2 tài khoản học sinh tạm và **tự động xoá sạch** trong khối `finally` (`ON DELETE CASCADE` xoá kèm lượt nộp bài mẫu).
- **Khoá IP sau `SEC-18`:** `SEC-18` luôn chạy cuối cùng và làm IP `localhost` bị khoá ~15 phút ở các endpoint auth. Nếu cần chạy lại test ngay lập tức, hãy **restart backend** (`npm run dev`) để reset bộ đếm rate-limit trong RAM, hoặc chạy với `SEC_SKIP_RATE_LIMIT=1`.
- **Phạm vi:** Bộ script này là kiểm thử hồi quy bảo mật tự động (CI smoke test), không thay thế quét động chuyên sâu (**OWASP ZAP**), quét secret (**gitleaks**) hay pentest thủ công.
