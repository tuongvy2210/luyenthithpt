import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as examController from '../controllers/exam.controller';

const router = Router();

// Public: Xem danh sách và chi tiết đề
router.get('/', examController.getExams);
router.get('/:id', examController.getExamById);

// Protected: Lấy câu hỏi để làm bài và nộp bài
router.get('/:id/questions', authenticate, examController.getExamQuestions);
router.post('/:id/submit', authenticate, examController.submitExam);

export default router;
