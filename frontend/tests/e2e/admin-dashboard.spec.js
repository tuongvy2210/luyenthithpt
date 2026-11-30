import { test, expect } from '@playwright/test'
import { buildAdminStats, MOCK_ADMIN, seedSession, setupBaseMocks, trackPageErrors } from './helpers/mockApi'

test.describe('Khu vực quản trị & Dashboard (Admin UI)', () => {
  test('UI-06: Bảo vệ phân quyền - truy cập /admin khi chưa đăng nhập bị chuyển hướng về /admin/login', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page)
    await page.goto('/admin')

    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('UI-07: Đăng nhập quản trị thành công vào Dashboard và hiển thị đầy đủ thống kê hệ thống', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page, {
      handler: async (route, url) => {
        if (url.pathname === '/api/auth/admin/login') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              data: {
                accessToken: 'mock-admin-token',
                refreshToken: 'mock-admin-refresh',
                user: MOCK_ADMIN,
              },
            }),
          })
          return true
        }
        return false
      },
    })

    await page.goto('/admin/login')
    await page.fill('#admin-identifier', MOCK_ADMIN.email)
    await page.fill('#admin-password', 'Admin@12345')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()

    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { name: 'Tổng quan hệ thống' })).toBeVisible()
    await expect(page.getByText('540')).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('UI-08: Admin Dashboard lọc khoảng ngày kích hoạt Skeleton Loading và cập nhật dữ liệu mới', async ({ page }) => {
    const pageErrors = trackPageErrors(page)

    // Dùng Promise gate thay cho setTimeout cố định để kiểm tra trạng thái Skeleton chính xác 100% (không flaky)
    let release30dResponse
    const wait30dGate = new Promise((resolve) => {
      release30dResponse = resolve
    })

    await setupBaseMocks(page, {
      handler: async (route, url) => {
        if (url.pathname === '/api/admin/stats') {
          const from = url.searchParams.get('from')
          const to = url.searchParams.get('to')
          const spanDays = from && to ? Math.round((new Date(to) - new Date(from)) / 86400000) : 13
          const is30Days = spanDays >= 25

          if (is30Days) {
            await wait30dGate
          }

          const payload = is30Days
            ? buildAdminStats({ totalAttempts: 912, avgScore: 8.4 })
            : buildAdminStats({ totalAttempts: 540, avgScore: 7.6 })

          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true, data: payload }),
          })
          return true
        }
        return false
      },
    })

    await seedSession(page, 'ADMIN')
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Tổng quan hệ thống' })).toBeVisible()
    await expect(page.getByText('540')).toBeVisible()

    // Bấm nút chọn nhanh "30 ngày" trên DateRangePicker
    await page.getByRole('button', { name: '30 ngày', exact: true }).click()

    // Xác minh Skeleton Loading xuất hiện chắc chắn trong khi API đang pending
    await expect(page.locator('.dash-skeleton')).toBeVisible()

    // Mở cổng cho API 30 ngày trả dữ liệu
    release30dResponse()

    // Skeleton biến mất và số liệu mới (912) hiển thị
    await expect(page.locator('.dash-skeleton')).toBeHidden()
    await expect(page.getByText('912')).toBeVisible()
    expect(pageErrors).toEqual([])
  })
})
