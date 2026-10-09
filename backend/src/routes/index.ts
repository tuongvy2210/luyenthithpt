import { Router } from 'express';
import { pool } from '../config/db';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import mailRoutes from './mail.routes';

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

// Các phase sau: subjects, questions, exams, practice, analytics, learning-paths, ai ...

export default router;
