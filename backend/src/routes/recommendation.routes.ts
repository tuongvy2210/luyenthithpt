import { Router } from 'express';
import * as recommendationController from '../controllers/recommendation.controller';
import * as practiceController from '../controllers/practice.controller';
import * as progressController from '../controllers/progress.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Gắn chung tiền tố /api/learning cùng learning.routes.ts

// GET /api/learning/recommendations?subject=TOAN (cần đăng nhập)
router.get('/recommendations', authenticate, recommendationController.getRecommendations);

// POST /api/learning/generate-plan  body: { subject: "TOAN" } (cần đăng nhập)
router.post('/generate-plan', authenticate, recommendationController.generatePlan);

// GET /api/learning/practice?topic=3&difficulty=EASY&count=10 — bốc câu hỏi ngẫu nhiên theo chủ đề (không kèm đáp án)
router.get('/practice', authenticate, practiceController.startPractice);

// POST /api/learning/practice/check — chấm bài luyện theo chủ đề, trả đáp án + lời giải và lưu kết quả vào phân tích
router.post('/practice/check', authenticate, practiceController.checkPractice);

// GET /api/learning/progress?subject=TOAN — tiến bộ theo ngày + so sánh trước/sau khi luyện từng chủ đề (cần đăng nhập)
router.get('/progress', authenticate, progressController.getProgress);

export default router;
