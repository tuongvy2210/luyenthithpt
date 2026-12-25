import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import * as examController from '../controllers/exam.controller';
import * as v from '../validators/exam.validator';
import validate from '../middlewares/validate.middleware';
import { handleOptionalExcelUpload, handleQuestionImageUpload } from '../middlewares/upload.middleware';

const router = Router();

// Protected (Admin): Danh sách đề gồm cả đề đang ẩn (đặt trước '/:id' để không bị nhận nhầm là id)
router.get('/admin', authenticate, authorize('ADMIN'), v.listExamsForAdmin, validate, examController.getExamsForAdmin);

// Public: Xem danh sách và chi tiết đề (chỉ đề đang công khai)
router.get('/', examController.getExams);
router.get('/:id', examController.getExamById);

// Protected (Admin): Tải ảnh cho câu hỏi
router.post(
  '/questions/upload-image',
  authenticate,
  authorize('ADMIN'),
  handleQuestionImageUpload,
  examController.uploadQuestionImage
);

// Protected (Admin): Gắn/cập nhật ảnh trực tiếp cho câu hỏi (qua upload file hoặc URL)
router.post(
  '/questions/:questionId/image',
  authenticate,
  authorize('ADMIN'),
  handleQuestionImageUpload,
  examController.setQuestionImage
);
router.put(
  '/questions/:questionId/image',
  authenticate,
  authorize('ADMIN'),
  examController.setQuestionImage
);
router.delete(
  '/questions/:questionId/image',
  authenticate,
  authorize('ADMIN'),
  examController.removeQuestionImage
);

// Protected (Admin): Chỉnh sửa câu hỏi thủ công
router.put(
  '/questions/:questionId',
  authenticate,
  authorize('ADMIN'),
  v.updateQuestion,
  validate,
  examController.updateQuestion
);

// Protected (Admin): Lấy đầy đủ câu hỏi nội bộ kèm đáp án và lời giải của đề
router.get(
  '/:id/admin-questions',
  authenticate,
  authorize('ADMIN'),
  examController.getExamQuestionsForAdmin
);

// Protected (Admin): Chi tiết đề bất kể trạng thái, và ẩn/hiện đề
router.get('/:id/admin', authenticate, authorize('ADMIN'), examController.getExamByIdForAdmin);
router.patch(
  '/:id/visibility',
  authenticate,
  authorize('ADMIN'),
  v.setExamVisibility,
  validate,
  examController.setExamVisibility
);

// Protected (Student; Admin xem được cả đề đang ẩn): Lấy câu hỏi để làm bài và nộp bài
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
