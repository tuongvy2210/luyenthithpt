# Ôn Thi THPT – Frontend

Giao diện người dùng **React 18 + Vite** cho hệ thống ôn luyện thi tốt nghiệp THPT tích hợp AI.

---

## 1. Yêu cầu hệ thống

- **Node.js** `>= 18.0.0` (khuyên dùng v20 LTS hoặc v22 LTS)
- **npm** `>= 9.0.0`

## 2. Cài đặt & Khởi chạy

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

- Trong môi trường development, Vite tự động proxy các request `/api` và `/uploads` sang backend tại `http://localhost:8080` (cấu hình trong `vite.config.js`).
- Nếu cần trỏ sang địa chỉ backend khác, tạo file `.env.local` (không commit lên Git) và khai báo:
  ```ini
  VITE_API_URL=<BACKEND_BASE_URL>
  ```

## 3. Danh sách Scripts (`package.json`)

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Khởi chạy Vite dev server tại `http://localhost:5173` |
| `npm run build` | Build bản production vào thư mục `dist/` |
| `npm run preview` | Xem trước bản build production |
| `npm run test:e2e` | Chạy bộ 11 test giao diện tự động bằng Playwright (headless) |
| `npm run test:e2e:headed` | Chạy Playwright có mở cửa sổ trình duyệt để quan sát trực tiếp |
| `npm run test:e2e:ui` | Mở Playwright UI Mode để debug từng bước |
| `npm run test:e2e:report` | Mở báo cáo HTML của lần chạy Playwright gần nhất |

## 4. Kiểm thử giao diện tự động (Playwright E2E)

Xem hướng dẫn cài đặt trình duyệt Chromium, cách chạy từng nhóm test, mở báo cáo HTML và danh sách 10 kịch bản, 11 ca test (`UI-01` → `UI-10`) tại [tests/e2e/README.md](tests/e2e/README.md).

## 5. Cấu trúc thư mục

```text
frontend/
├── playwright.config.js     # Cấu hình Playwright E2E
├── vite.config.js           # Cấu hình Vite & proxy sang backend
├── tests/
│   └── e2e/                 # Các kịch bản kiểm thử giao diện tự động
├── public/                  # Tài nguyên tĩnh (logo, ảnh môn học)
└── src/
    ├── api/                 # Axios client & hàm gọi API theo từng module
    ├── components/          # Component dùng chung & các widget Dashboard
    ├── context/             # AuthContext (tách phiên site/admin), SettingsContext
    ├── layouts/             # AdminLayout
    ├── pages/               # Trang học sinh & khu vực quản trị (pages/admin/)
    └── utils/               # Tiện ích định dạng, sắp xếp, xử lý dữ liệu
```
