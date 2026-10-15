import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import * as adminController from '../controllers/admin.controller';

const router = Router();

// GET /api/admin/stats (Admin dashboard stats)
router.get('/stats', authenticate, authorize('ADMIN'), adminController.getStats);

export default router;
