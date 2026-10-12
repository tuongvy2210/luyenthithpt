import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as attemptController from '../controllers/attempt.controller';

const router = Router();

// Tất cả API attempts đều yêu cầu đăng nhập
router.use(authenticate);

// /me và /me/stats phải đặt trước /:attemptId
router.get('/me', attemptController.getMyAttempts);
router.get('/me/stats', attemptController.getMyStats);
router.get('/:attemptId', attemptController.getAttemptDetail);

export default router;
