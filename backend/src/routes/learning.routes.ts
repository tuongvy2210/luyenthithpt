import { Router } from 'express';
import * as learningController from '../controllers/learning.controller';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import * as v from '../validators/learning.validator';

const router = Router();

// GET /api/learning/analytics?subject=TOAN (cần đăng nhập)
router.get('/analytics', authenticate, v.analyticsQuery, validate, learningController.getAnalytics);

// GET /api/learning/weak-topics?subject=TOAN (cần đăng nhập)
router.get('/weak-topics', authenticate, v.analyticsQuery, validate, learningController.getWeakTopics);

export default router;
