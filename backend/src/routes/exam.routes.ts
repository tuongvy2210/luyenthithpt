import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import * as examController from '../controllers/exam.controller';
import * as v from '../validators/exam.validator';
import validate from '../middlewares/validate.middleware';
import { handleOptionalExcelUpload } from '../middlewares/upload.middleware';

const router = Router();

// Public: Xem danh sách và chi tiết đề
router.get('/', examController.getExams);
router.get('/:id', examController.getExamById);

// Protected (Student): Lấy câu hỏi để làm bài và nộp bài
router.get('/:id/questions', authenticate, examController.getExamQuestions);
router.post('/:id/submit', authenticate, examController.submitExam);

// Protected (Admin): Quản trị đề thi và câu hỏi
router.post('/', authenticate, authorize('ADMIN'), v.createExam, validate, examController.createExam);
router.put('/:id', authenticate, authorize('ADMIN'), v.updateExam, validate, examController.updateExam);
router.delete('/:id', authenticate, authorize('ADMIN'), v.deleteExam, validate, examController.deleteExam);
router.post(
  '/:id/questions/import',
  authenticate,
  authorize('ADMIN'),
  v.importQuestions,
  validate,
  handleOptionalExcelUpload,
  examController.importQuestions
);

export default router;
