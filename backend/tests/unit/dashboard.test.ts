export {};

jest.mock('../../src/config/db', () => ({
  pool: {
    query: jest.fn(),
  },
}));

const { pool } = require('../../src/config/db');
const { normalizeDateRange, getAdminStats } = require('../../src/models/exam.model');
const adminController = require('../../src/controllers/admin.controller');

describe('Admin Dashboard - Date Range Filtering & Stats (White-box Unit Tests)', () => {
  describe('normalizeDateRange - Chuẩn hoá khoảng thời gian lọc', () => {
    it('mặc định trả về đúng 14 ngày gần nhất khi không truyền from/to', () => {
      const res = normalizeDateRange();
      expect(res.days).toHaveLength(14);
      expect(res.days[0]).toBe(res.fromIso);
      expect(res.days[res.days.length - 1]).toBe(res.toIso);
    });

    it('ngày mặc định tính theo giờ Việt Nam kể cả khi máy chủ chạy UTC', () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-15T18:30:00Z')); // 01:30 ngày 16/12 ở Việt Nam
      try {
        expect(normalizeDateRange().toIso).toBe('2026-12-16');
      } finally {
        jest.useRealTimers();
      }
    });

    it('giữ nguyên khoảng ngày hợp lệ và sinh đủ chuỗi ngày liên tiếp', () => {
      const res = normalizeDateRange('2026-11-01', '2026-11-05');
      expect(res).toEqual({
        fromIso: '2026-11-01',
        toIso: '2026-11-05',
        days: ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'],
      });
    });

    it('tự động đảo ngược nếu from > to', () => {
      const res = normalizeDateRange('2026-11-10', '2026-11-08');
      expect(res.fromIso).toBe('2026-11-08');
      expect(res.toIso).toBe('2026-11-10');
      expect(res.days).toEqual(['2026-11-08', '2026-11-09', '2026-11-10']);
    });

    it('giới hạn tối đa 90 ngày khi khoảng thời gian vượt quá 90 ngày', () => {
      const res = normalizeDateRange('2026-01-01', '2026-12-31');
      expect(res.toIso).toBe('2026-12-31');
      expect(res.days).toHaveLength(90);
      expect(res.fromIso).toBe('2026-10-03');
    });

    it('bỏ qua ngày không hợp lệ (vd: 2026-02-30, chuỗi sai định dạng) và dùng mặc định', () => {
      const res = normalizeDateRange('2026-02-30', 'not-a-date');
      expect(res.days).toHaveLength(14);
    });
  });

  describe('getAdminStats - Lọc from/to trên Phổ điểm, Môn học, Xu hướng, Lượt nộp & Đề hot', () => {
    it('truyền đúng [fromIso, toIso] cho tất cả 6 truy vấn theo thời gian và tính đúng số liệu', async () => {
      pool.query
        // 1. totalUsers
        .mockResolvedValueOnce([[{ totalUsers: 120 }]])
        // 2. examTotals
        .mockResolvedValueOnce([[{ totalExams: 25, totalAttempts: 500 }]])
        // 3. totalQuestions
        .mockResolvedValueOnce([[{ totalQuestions: 1000 }]])
        // 4. attemptStats (Phổ điểm theo from/to)
        .mockResolvedValueOnce([[{ attemptCount: 10, avgScore: 7.25, b1: 1, b2: 1, b3: 2, b4: 3, b5: 3 }]])
        // 5. bySubject (Thống kê môn theo from/to)
        .mockResolvedValueOnce([
          [
            { code: 'TOAN', name: 'Toán học', count: 10, attempts: 6, avgScore: 7.5 },
            { code: 'LY', name: 'Vật lý', count: 5, attempts: 4, avgScore: 6.8 },
          ],
        ])
        // 6. attemptTrendRows (Xu hướng đề theo from/to)
        .mockResolvedValueOnce([
          [
            { day: '2026-11-01', count: 4 },
            { day: '2026-11-03', count: 6 },
          ],
        ])
        // 7. practiceTrendRows (Xu hướng chủ đề theo from/to)
        .mockResolvedValueOnce([[{ day: '2026-11-02', count: 5 }]])
        // 8. targetExamRows
        .mockResolvedValueOnce([
          [
            { code: 'THPT', students: 80 },
            { code: 'DGNL_HCM', students: 20 },
          ],
        ])
        // 9. recentAttemptRows (Lượt nộp gần đây theo from/to)
        .mockResolvedValueOnce([
          [
            {
              id: 99,
              exam_id: 5,
              score: 8.5,
              total_score: 10,
              duration_seconds: 1800,
              submitted_at: '2026-11-03T10:00:00.000Z',
              student_name: 'Nguyễn Văn A',
              exam_title: 'Đề minh hoạ Toán 2026',
              subject_name: 'Toán học',
            },
          ],
        ])
        // 10. hotExamRows (Top đề hot theo from/to)
        .mockResolvedValueOnce([
          [
            {
              id: 5,
              title: 'Đề minh hoạ Toán 2026',
              exam_type: 'THPT',
              subject_name: 'Toán học',
              attempts: 6,
              avg_score: 7.5,
            },
          ],
        ]);

      const stats = await getAdminStats({ from: '2026-11-01', to: '2026-11-03' });

      // Xác minh 6 truy vấn theo thời gian đều nhận đúng [fromIso, toIso]
      expect(pool.query).toHaveBeenCalledTimes(10);
      const calls = pool.query.mock.calls;
      const dateParams = ['2026-11-01', '2026-11-03'];

      // Gom và lọc theo ngày Việt Nam, không theo múi giờ của CSDL
      for (const i of [3, 4, 5, 6, 8, 9]) {
        expect(calls[i][0]).toContain("CONVERT_TZ(?, '+07:00', @@session.time_zone)");
      }
      expect(calls[5][0]).toContain("CONVERT_TZ(submitted_at, @@session.time_zone, '+07:00')");
      expect(calls[6][0]).toContain("CONVERT_TZ(created_at, @@session.time_zone, '+07:00')");
      expect(calls[3][1]).toEqual(dateParams); // attemptStats (scoreDistribution)
      expect(calls[4][1]).toEqual(dateParams); // bySubject
      expect(calls[5][1]).toEqual(dateParams); // attemptTrendRows
      expect(calls[6][1]).toEqual(dateParams); // practiceTrendRows
      expect(calls[8][1]).toEqual(dateParams); // recentAttemptRows
      expect(calls[9][1]).toEqual(dateParams); // hotExamRows

      // Kiểm tra dữ liệu tổng hợp trả về
      expect(stats.totalUsers).toBe(120);
      expect(stats.totalExams).toBe(25);
      expect(stats.totalSubjects).toBe(2);
      expect(stats.totalQuestions).toBe(1000);
      expect(stats.avgScore).toBe(7.25);

      // Lượt làm bài: tổng bài nộp thật từ trước tới nay, không theo from/to và không cộng attempt_count
      expect(stats.totalAttempts).toBe(500);
      expect(calls[1][0]).toContain('FROM exam_attempts');
      expect(calls[1][0]).not.toContain('attempt_count');

      expect(stats.trend).toEqual([
        { iso: '2026-11-01', date: '01/11', attempts: 4, practice: 0 },
        { iso: '2026-11-02', date: '02/11', attempts: 0, practice: 5 },
        { iso: '2026-11-03', date: '03/11', attempts: 6, practice: 0 },
      ]);

      expect(stats.scoreDistribution.total).toBe(10);
      expect(stats.scoreDistribution.buckets.map((b: any) => b.pct)).toEqual([10, 10, 20, 30, 30]);

      expect(stats.targetExamBreakdown.find((t: any) => t.code === 'THPT').pct).toBe(80);
      expect(stats.targetExamBreakdown.find((t: any) => t.code === 'DGNL_HCM').pct).toBe(20);
      expect(stats.targetExamBreakdown.find((t: any) => t.code === 'DGNL_HN').pct).toBe(0);

      expect(stats.recentAttempts).toHaveLength(1);
      expect(stats.recentAttempts[0].studentName).toBe('Nguyễn Văn A');
      expect(stats.hotExams).toHaveLength(1);
      expect(stats.hotExams[0]).toMatchObject({ id: 5, attempts: 6, avgScore: 7.5 });
    });

    it('xử lý khoảng thời gian không có dữ liệu và fallback an toàn khi practice_sessions lỗi', async () => {
      pool.query
        .mockResolvedValueOnce([[{ totalUsers: 10 }]])
        .mockResolvedValueOnce([[{ totalExams: 3, totalAttempts: 0 }]])
        .mockResolvedValueOnce([[{ totalQuestions: 120 }]])
        .mockResolvedValueOnce([[{ attemptCount: 0, avgScore: 0, b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 }]])
        .mockResolvedValueOnce([[{ code: 'TOAN', name: 'Toán học', count: 3, attempts: 0, avgScore: 0 }]])
        .mockResolvedValueOnce([[]])
        .mockRejectedValueOnce(new Error('Table practice_sessions does not exist'))
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]]);

      const stats = await getAdminStats({ from: '2020-01-01', to: '2020-01-02' });

      expect(stats.scoreDistribution.total).toBe(0);
      expect(stats.scoreDistribution.buckets.every((b: any) => b.count === 0 && b.pct === 0)).toBe(true);
      expect(stats.trend).toEqual([
        { iso: '2020-01-01', date: '01/01', attempts: 0, practice: 0 },
        { iso: '2020-01-02', date: '02/01', attempts: 0, practice: 0 },
      ]);
      expect(stats.bySubject[0]).toMatchObject({ code: 'TOAN', exams: 3, attempts: 0, avgScore: 0 });
      expect(stats.recentAttempts).toEqual([]);
      expect(stats.hotExams).toEqual([]);
    });
  });

  describe('adminController.getStats', () => {
    it('đọc query from/to hợp lệ và trả response thành công', async () => {
      pool.query
        .mockResolvedValueOnce([[{ totalUsers: 5 }]])
        .mockResolvedValueOnce([[{ totalExams: 1, totalAttempts: 0 }]])
        .mockResolvedValueOnce([[{ totalQuestions: 40 }]])
        .mockResolvedValueOnce([[{ attemptCount: 0, avgScore: 0, b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 }]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]]);

      const req: any = { query: { from: '2026-11-01', to: '2026-11-02' } };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      adminController.getStats(req, res, next);
      await new Promise((resolve) => setImmediate(resolve));

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            totalUsers: 5,
            trend: expect.arrayContaining([
              expect.objectContaining({ iso: '2026-11-01' }),
              expect.objectContaining({ iso: '2026-11-02' }),
            ]),
          }),
        })
      );
    });

    it('dùng khoảng mặc định 14 ngày khi query không truyền from/to', async () => {
      pool.query
        .mockResolvedValueOnce([[{ totalUsers: 2 }]])
        .mockResolvedValueOnce([[{ totalExams: 1, totalAttempts: 0 }]])
        .mockResolvedValueOnce([[{ totalQuestions: 20 }]])
        .mockResolvedValueOnce([[{ attemptCount: 0, avgScore: 0, b1: 0, b2: 0, b3: 0, b4: 0, b5: 0 }]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]])
        .mockResolvedValueOnce([[]]);

      const req: any = { query: {} };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      adminController.getStats(req, res, next);
      await new Promise((resolve) => setImmediate(resolve));

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json.mock.calls[0][0].data.trend).toHaveLength(14);
    });
  });
});
