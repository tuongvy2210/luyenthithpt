# Hướng dẫn Kiểm thử Giao diện Tự động (Playwright E2E)

Thư mục này chứa bộ kiểm thử giao diện tự động (End-to-End UI Testing) bằng **Playwright** cho Frontend Ôn Thi THPT.

## 1. Cấu trúc thư mục

```text
frontend/tests/e2e/
├── README.md                    # Tài liệu hướng dẫn này
├── helpers/
│   └── mockApi.js               # Dữ liệu giả lập, route mock /api/*, seedSession & bắt lỗi pageerror
├── auth.spec.js                 # UI-02, UI-03, UI-04 (Đăng nhập, Đăng ký, Validation)
├── student-exam.spec.js         # UI-01, UI-05, UI-09, UI-10 (Trang chủ, Kho đề thi, Chi tiết đề thi, Mất mạng khi nộp bài)
└── admin-dashboard.spec.js      # UI-06, UI-07, UI-08 (Phân quyền /admin, Dashboard, Skeleton Loading)
```

---

## 2. Cài đặt (chỉ làm 1 lần sau khi clone/pull code)

Yêu cầu: **Node.js `>= 18.0.0`** và **npm `>= 9.0.0`**.

```bash
cd frontend
npm install
npx playwright install chromium
```

> Lệnh `npx playwright install chromium` sẽ tải trình duyệt Chromium chuẩn cho Playwright (lưu tại `%LOCALAPPDATA%\ms-playwright` trên Windows hoặc `~/.cache/ms-playwright` trên macOS/Linux).

---

## 3. Các bước chạy kiểm thử

> Bộ test mặc định **tự động khởi chạy Vite** ở cổng `4173` và chặn riêng các request `/api/...` bằng `helpers/mockApi.js`, nên **không cần bật Backend hay MySQL**, chạy ổn định và không chứa mật khẩu/token thật.

### Chạy toàn bộ 11 ca test (Headless)

```bash
# Nếu đang ở thư mục frontend/
npm run test:e2e

# Hoặc chạy từ thư mục gốc (luyenthithpt/)
npm --prefix frontend run test:e2e
```

### Chạy riêng từng nhóm chức năng

```bash
cd frontend
npx playwright test tests/e2e/auth.spec.js
npx playwright test tests/e2e/student-exam.spec.js
npx playwright test tests/e2e/admin-dashboard.spec.js
```

### Chế độ trực quan & Debug (dùng khi demo hoặc kiểm tra lỗi)

```bash
# Mở cửa sổ trình duyệt thật xem Playwright tự thao tác
npm --prefix frontend run test:e2e:headed

# Mở Playwright UI Mode (xem timeline từng bước, DOM snapshot, network)
npm --prefix frontend run test:e2e:ui
```

### Xem & chụp ảnh Báo cáo HTML

Sau mỗi lần chạy, Playwright tự động xuất báo cáo HTML tại `frontend/playwright-report/`. Mở báo cáo bằng lệnh:

```bash
npm --prefix frontend run test:e2e:report
```

*(Nếu có test fail, ảnh chụp màn hình và video của riêng test fail sẽ được lưu tự động tại `frontend/test-results/`).*

---

## 4. Danh sách 10 kịch bản E2E (11 ca test)

| Mã | File | Kịch bản kiểm thử |
| --- | --- | --- |
| `UI-01` | `student-exam.spec.js` | Trang chủ hiển thị Hero, số liệu đề thi/câu hỏi và điều hướng sang Kho đề thi |
| `UI-02` | `auth.spec.js` | Đăng nhập học sinh báo lỗi validation khi bỏ trống và báo lỗi API khi sai mật khẩu |
| `UI-03` | `auth.spec.js` | Đăng nhập học sinh thành công, lưu phiên và hiển thị lời chào trên Trang chủ & Header |
| `UI-04` | `auth.spec.js` | Trang đăng ký kiểm tra validation SĐT, mật khẩu xác nhận không khớp và điều khoản |
| `UI-05` | `student-exam.spec.js` | Kho đề thi hiển thị danh sách, lọc theo môn học (Vật lý) và tìm kiếm từ khóa |
| `UI-06` | `admin-dashboard.spec.js` | Bảo vệ phân quyền: truy cập `/admin` khi chưa đăng nhập bị chuyển về `/admin/login` |
| `UI-07` | `admin-dashboard.spec.js` | Đăng nhập quản trị thành công vào Dashboard và hiển thị đầy đủ thống kê hệ thống |
| `UI-08` | `admin-dashboard.spec.js` | Admin Dashboard lọc khoảng ngày (`30 ngày`) kích hoạt Skeleton Loading (`.dash-skeleton`) và cập nhật số liệu mới |
| `UI-09` | `student-exam.spec.js` | Chi tiết đề thi hiển thị thông số, chuyển `/login` khi chưa đăng nhập và mở hộp thoại xác nhận khi đã đăng nhập |
| `UI-10` | `student-exam.spec.js` | Mất mạng khi nộp bài vẫn giữ câu trả lời và nộp lại được. Chạy 2 ca: lỗi ở bước nộp bài (`submit`) và lỗi ở bước xin thẻ đăng nhập mới (`refresh`) |

---

## 5. Ghi chú kỹ thuật & Tối ưu đã áp dụng

- **Tự động kiểm tra lỗi JS ngầm (`pageerror`):** Mọi test đều gắn `trackPageErrors(page)` và assert mảng lỗi bằng rỗng (`expect(pageErrors).toEqual([])`) để tránh pass giả khi component ném exception ngầm.
- **Không dùng `setTimeout` cố định (tránh flaky):** `UI-08` dùng Promise gate giữ response `/api/admin/stats` đang pending cho tới khi xác minh xong `.dash-skeleton` hiển thị rồi mới trả dữ liệu.
- **Chặn đúng route `/api/`:** Dùng regex `/^https?:\/\/[^/]+\/api\//` để không ảnh hưởng tới file mã nguồn `/src/api/*.js` của Vite dev server.
- **Chạy trên URL đã có sẵn (tuỳ chọn):** Có thể truyền `E2E_BASE_URL=http://localhost:5173` để chạy thẳng vào server Frontend đang bật sẵn mà không cần Playwright tự bật Vite mới.
- **Thư mục `playwright-report/` và `test-results/`:** Đã được thêm vào `.gitignore`, không commit lên Git.
