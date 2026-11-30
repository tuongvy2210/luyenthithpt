import { test, expect } from '@playwright/test'
import { MOCK_STUDENT, setupBaseMocks, trackPageErrors } from './helpers/mockApi'

test.describe('Xác thực tài khoản học sinh (Auth UI)', () => {
  test('UI-02: Đăng nhập học sinh báo lỗi validation khi bỏ trống và báo lỗi API khi sai mật khẩu', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page, {
      handler: async (route, url) => {
        if (url.pathname === '/api/auth/login') {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ status: 401, message: 'Email hoặc mật khẩu không chính xác' }),
          })
          return true
        }
        return false
      },
    })

    await page.goto('/login')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await expect(page.getByText('Vui lòng nhập email hoặc số điện thoại')).toBeVisible()
    await expect(page.getByText('Vui lòng nhập mật khẩu')).toBeVisible()

    await page.fill('#identifier', MOCK_STUDENT.email)
    await page.fill('#password', 'SaiMatKhau123')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()

    await expect(page.locator('.alert--error')).toContainText('Email hoặc mật khẩu không chính xác')
    expect(pageErrors).toEqual([])
  })

  test('UI-03: Đăng nhập học sinh thành công lưu phiên và hiển thị lời chào trên Trang chủ', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page, {
      handler: async (route, url) => {
        if (url.pathname === '/api/auth/login') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              data: {
                accessToken: 'mock-student-token',
                refreshToken: 'mock-student-refresh',
                user: MOCK_STUDENT,
              },
            }),
          })
          return true
        }
        return false
      },
    })

    await page.goto('/login')
    await page.fill('#identifier', MOCK_STUDENT.email)
    await page.fill('#password', 'Student@123')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()

    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText(`Xin chào, ${MOCK_STUDENT.fullName}!`)).toBeVisible()
    await expect(page.locator('.user-menu__name')).toHaveText(MOCK_STUDENT.fullName)
    expect(pageErrors).toEqual([])
  })

  test('UI-04: Trang đăng ký kiểm tra validation định dạng SĐT, mật khẩu không khớp và điều khoản', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page)
    await page.goto('/register')

    await page.fill('#fullName', 'Trần Thị B')
    await page.fill('#email', 'tranb@gmail.com')
    await page.fill('#phone', '12345')
    await page.fill('#password', 'MatKhau123')
    await page.fill('#confirmPassword', 'KhacMatKhau')
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()

    await expect(page.getByText('Số điện thoại không hợp lệ')).toBeVisible()
    await expect(page.getByText('Mật khẩu xác nhận không khớp')).toBeVisible()
    await expect(page.getByText('Bạn cần đồng ý với điều khoản sử dụng')).toBeVisible()
    expect(pageErrors).toEqual([])
  })
})
