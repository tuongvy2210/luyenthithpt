import { Router } from 'express';
import * as recommendationController from '../controllers/recommendation.controller';
import * as practiceController from '../controllers/practice.controller';
import * as progressController from '../controllers/progress.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { planLimiter } from '../middlewares/rateLimit.middleware';
import validate from '../middlewares/validate.middleware';
import * as v from '../validators/learning.validator';

const router = Router();

// Gắn chung tiền tố /api/learning cùng learning.routes.ts

// GET /api/learning/recommendations?subject=TOAN (cần đăng nhập)
router.get('/recommendations', authenticate, recommendationController.getRecommendations);

// POST /api/learning/generate-plan  body: { subject, days?, minutesPerDay?, examDate?, targetScore?, note?, refresh? }
// Lộ trình do LLM sắp xếp (nếu có cấu hình), dự phòng rule-based (cần đăng nhập)
router.post('/generate-plan', authenticate, planLimiter, v.generatePlan, validate, recommendationController.generatePlan);

// GET /api/learning/plan?subject=TOAN — lộ trình gần nhất đã lưu của học sinh trong môn (null nếu chưa có)
router.get('/plan', authenticate, v.analyticsQuery, validate, recommendationController.getLatestPlan);

// PATCH /api/learning/plans/:id/progress  body: { doneDays: [1, 2] } — lưu các ngày đã hoàn thành
router.patch('/plans/:id/progress', authenticate, v.updatePlanProgress, validate, recommendationController.updatePlanProgress);

// GET /api/learning/practice?topic=3&difficulty=EASY&count=10 — bốc câu hỏi ngẫu nhiên theo chủ đề (không kèm đáp án)
router.get('/practice', authenticate, practiceController.startPractice);

// POST /api/learning/practice/check — chấm bài luyện theo chủ đề, trả đáp án + lời giải và lưu kết quả vào phân tích
router.post('/practice/check', authenticate, practiceController.checkPractice);

// GET /api/learning/progress?subject=TOAN — tiến bộ theo ngày + so sánh trước/sau khi luyện từng chủ đề (cần đăng nhập)
router.get('/progress', authenticate, progressController.getProgress);

export default router;
