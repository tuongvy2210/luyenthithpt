# Hướng dẫn Kiểm thử Hiệu năng (Grafana k6)

Thư mục này chứa kịch bản kiểm thử hiệu năng chuẩn bằng **Grafana k6** cho Backend Ôn Thi THPT, tự động xuất báo cáo HTML Web Dashboard kèm biểu đồ timeline và bảng metric (`avg`, `med`, `p90`, `p95`, `p99`, `checks`, `thresholds`).

```text
backend/tests/performance/
├── README.md                    # Tài liệu hướng dẫn này
├── k6-load-test.js              # Kịch bản tải 4 giai đoạn (Public + Authenticated JWT)
├── run-k6.cjs                   # Runner bật Web Dashboard & tự xuất báo cáo HTML
└── reports/                     # Thư mục xuất kết quả (bỏ qua trên Git)
    ├── k6-report.html           # Báo cáo HTML kèm biểu đồ trực quan
    └── k6-summary.json          # Dữ liệu tổng hợp JSON
```

---

## 1. Cài đặt Grafana k6 (chỉ làm 1 lần)

### Windows (PowerShell, không cần quyền Admin – khuyên dùng)

Chạy lệnh sau để tải trực tiếp bản phát hành chính thức của Grafana k6 vào `%LOCALAPPDATA%\Programs\k6\k6.exe` (script `run-k6.cjs` tự động nhận diện đường dẫn này):

```powershell
$ProgressPreference = 'SilentlyContinue'
$dir = "$env:LOCALAPPDATA\Programs\k6"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$zip = "$env:TEMP\k6.zip"

curl.exe -fL 'https://github.com/grafana/k6/releases/download/v0.55.0/k6-v0.55.0-windows-amd64.zip' -o $zip
Expand-Archive -Path $zip -DestinationPath "$env:TEMP\k6_ext" -Force
$exe = Get-ChildItem "$env:TEMP\k6_ext" -Recurse -Filter k6.exe | Select-Object -First 1
Copy-Item $exe.FullName "$dir\k6.exe" -Force
Remove-Item $zip, "$env:TEMP\k6_ext" -Recurse -Force

# Kiểm tra cài đặt thành công
& "$dir\k6.exe" version
```

### macOS / Linux

- **macOS (Homebrew):** `brew install k6 && k6 version`
- **Ubuntu / Debian:**
  ```bash
  sudo gpg -k
  sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
  echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
  sudo apt-get update && sudo apt-get install k6 && k6 version
  ```

---

## 2. Các bước chạy kiểm thử

### Bước 1: Khởi chạy Backend

Đảm bảo Backend đang chạy ở `http://localhost:8080` (`/api/health` trả về `200 OK`):

```bash
cd backend
npm install
npm run dev
```

> `run-k6.cjs` tự động đọc `ADMIN_EMAIL` và `ADMIN_PASSWORD` trong `backend/.env` (nếu có) và chỉ đăng nhập **1 lần duy nhất trong `setup()`** để lấy JWT (tránh chạm `loginLimiter`). Nếu không có, k6 vẫn chạy đầy đủ luồng Public API.

### Bước 2: Chạy kiểm thử k6 & xuất báo cáo HTML

```bash
# Nếu đang ở thư mục backend/
npm run test:k6

# Hoặc chạy từ thư mục gốc (luyenthithpt/)
npm --prefix backend run test:k6
```

- **Xem biểu đồ realtime:** Trong lúc test chạy (~50 giây), mở trình duyệt vào `http://localhost:5665`.
- **Xem & chụp ảnh báo cáo:** Sau khi chạy xong, mở `backend/tests/performance/reports/k6-report.html` bằng trình duyệt.

---

## 3. Chi tiết kịch bản & Tuỳ chỉnh tham số

- **4 giai đoạn tải:** Warm-up `0 → 5 VU (10s)` → Normal Load `10 VU (20s)` → Peak `15 VU (15s)` → Ramp-down `0 VU (5s)`.
- **Ngưỡng đạt (Thresholds):** `http_req_failed < 1%`, `p(95) < 2000ms`, `p(99) < 3000ms`, `checks > 99%`.
- **Luồng nghiệp vụ (có think time `sleep`):**
  1. *Public:* `/api/health` → `/api/settings/public` → `/api/subjects` → `/api/exams` → `/api/exams/:id` → `/api/topics?subject=TOAN`.
  2. *Authenticated (JWT):* `/api/users/me` → `/api/admin/stats`.

Tuỳ chỉnh mức tải/đích đo qua biến môi trường (ví dụ PowerShell):

```powershell
$env:BASE_URL="http://localhost:8080"
$env:K6_VUS_LOAD="20"
$env:K6_VUS_PEAK="30"
npm --prefix backend run test:k6
```

---

## 4. Lưu ý khi đánh giá kết quả

- Khi chạy k6 trên cùng máy localhost với Backend, k6 và Node.js chia sẻ CPU; cần ghi rõ điều kiện môi trường đo này trong báo cáo.
- Thư mục `reports/` đã được thêm vào `.gitignore` (file sinh tự động), không commit lên Git.
