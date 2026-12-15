import { test, expect } from '@playwright/test'
import { seedSession, setupBaseMocks, trackPageErrors } from './helpers/mockApi'

test.describe('Luồng học sinh & Kho đề thi (Student UI)', () => {
  test('UI-01: Trang chủ hiển thị Hero, số liệu đề thi và điều hướng sang Kho đề thi', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page)
    await page.goto('/')

    await expect(page.getByRole('heading', { name: /Luyện thi tốt nghiệp THPT và ĐGNL miễn phí/i })).toBeVisible()
    await expect(page.locator('.hero__stats')).toContainText('3')
    await expect(page.locator('.hero__stats')).toContainText('90')

    await page.getByRole('link', { name: 'Vào kho đề thi' }).click()
    await expect(page).toHaveURL(/\/exams$/)
    await expect(page.getByRole('heading', { name: 'Kho đề thi' })).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('UI-05: Kho đề thi hiển thị danh sách, lọc theo môn học và tìm kiếm từ khóa', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page)
    await page.goto('/exams')

    await expect(page.getByText('3 đề thi')).toBeVisible()
    await expect(page.getByText('Đề minh họa Toán THPT 2026 - Số 01')).toBeVisible()

    // Lọc theo môn Vật lý
    await page.locator('.chip-group').getByRole('button', { name: 'Vật lý' }).click()
    await expect(page).toHaveURL(/subject=VAT_LY/)
    await expect(page.getByText('1 đề thi')).toBeVisible()
    await expect(page.getByText('Đề luyện tập Vật lý Chương 1')).toBeVisible()

    // Xóa bộ lọc và tìm kiếm theo từ khóa
    await page.getByRole('button', { name: 'Xoá bộ lọc' }).click()
    await page.getByPlaceholder('Tìm đề thi theo tên...').fill('Tiếng Anh')
    await page.getByRole('button', { name: 'Tìm kiếm' }).click()

    await expect(page.getByText('1 đề thi')).toBeVisible()
    await expect(page.getByText('Đề thi thử ĐGNL Tiếng Anh 2026')).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('UI-09: Chi tiết đề thi hiển thị thông số và hộp thoại xác nhận bắt đầu làm bài khi đã đăng nhập', async ({ page }) => {
    const pageErrors = trackPageErrors(page)
    await setupBaseMocks(page)

    // 1. Khi chưa đăng nhập -> nút yêu cầu đăng nhập và chuyển sang /login
    await page.goto('/exams/101')
    await expect(page.getByRole('heading', { name: 'Đề minh họa Toán THPT 2026 - Số 01' })).toBeVisible()
    await expect(page.locator('.exam-detail__stats')).toContainText('22')
    await expect(page.locator('.exam-detail__stats')).toContainText('90')
    await page.getByRole('button', { name: 'Đăng nhập để làm bài' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByText('Vui lòng đăng nhập để tiếp tục')).toBeVisible()

    // 2. Khi đã đăng nhập học sinh -> bấm "Bắt đầu làm bài" mở hộp thoại xác nhận
    await seedSession(page, 'STUDENT')
    await page.goto('/exams/101')
    await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click()
    await expect(page.getByText(/Bạn sẽ có 90 phút để hoàn thành 22 câu/i)).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  for (const failAt of ['submit', 'refresh']) {
    test(`UI-10: Mất mạng khi nộp bài (lỗi ở bước ${failAt}) vẫn giữ câu trả lời và nộp lại được`, async ({ page }) => {
      let online = false
      let submitted = null
      const json = (route, data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ success: status < 400, data }) })
      await seedSession(page, 'STUDENT')
      await setupBaseMocks(page, {
        handler: async (route, url, req) => {
          if (url.pathname === '/api/exams/101/questions') {
            await json(route, [{ key: 'I', label: 'Phần I', questions: [1, 2].map((n) => ({ id: n, order: n, type: 'MCQ', content: `Nội dung câu ${n}`, options: ['A', 'B'].map((key) => ({ key, text: `Phương án ${key}` })) })) }])
            return true
          }
          if (url.pathname === '/api/auth/refresh') {
            await (online ? json(route, { accessToken: 'mock-student-token-2', refreshToken: 'r2' }) : route.abort('internetdisconnected'))
            return true
          }
          if (req.method() === 'POST' && url.pathname.startsWith('/api/exams/101/')) {
            const expired = failAt === 'refresh' && !req.headers().authorization.includes('token-2')
            if (expired) await json(route, null, 401)
            else if (!online) await route.abort('internetdisconnected')
            else { submitted = req.postDataJSON(); await json(route, { attemptId: 9, score: 5, totalScore: 10 }) }
            return true
          }
          return false
        },
      })
      await page.goto('/exams/101/take')
      await page.getByText('Phương án B').click()
      await page.getByRole('button', { name: 'Nộp bài' }).click()
      await page.getByRole('button', { name: 'Nộp bài' }).last().click()

      const alert = page.getByRole('alert')
      await expect(alert).toContainText('Không thể kết nối tới máy chủ')
      await expect(page).toHaveURL(/\/exams\/101\/take$/)
      await expect(page.locator('.option-card.is-selected')).toContainText('Phương án B')

      online = true
      await alert.getByRole('button', { name: 'Nộp lại' }).click()
      await expect(page).toHaveURL(/\/exams\/101\/results\/9$/)
      expect(submitted.answers).toEqual({ 1: 'B' })
    })
  }
})
