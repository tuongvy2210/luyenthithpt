import { Router } from 'express';
import { pool } from '../config/db';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import mailRoutes from './mail.routes';
import subjectRoutes from './subject.routes';
import examRoutes from './exam.routes';
import attemptRoutes from './attempt.routes';
import adminRoutes from './admin.routes';
import topicRoutes from './topic.routes';
import learningRoutes from './learning.routes';
import recommendationRoutes from './recommendation.routes';
import settingRoutes from './setting.routes';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    await pool.query('SELECT 1');
    success(res, { time: new Date().toISOString() }, 'API and database operating normally');
  })
);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/mail', mailRoutes);
router.use('/subjects', subjectRoutes);
router.use('/topics', topicRoutes);
router.use('/exams', examRoutes);
router.use('/attempts', attemptRoutes);
router.use('/admin', adminRoutes);
router.use('/learning', learningRoutes);
router.use('/learning', recommendationRoutes);
router.use('/settings', settingRoutes);

export default router;
