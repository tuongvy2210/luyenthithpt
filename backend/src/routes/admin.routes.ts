import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import * as adminController from '../controllers/admin.controller';
import * as settingController from '../controllers/setting.controller';

const router = Router();

// GET /api/admin/stats (Admin dashboard stats)
router.get('/stats', authenticate, authorize('ADMIN'), adminController.getStats);

// Settings routes (Admin only)
router.get('/settings', authenticate, authorize('ADMIN'), settingController.getAdminSettings);
router.put('/settings', authenticate, authorize('ADMIN'), settingController.updateSettings);
router.post('/settings/clear-cache', authenticate, authorize('ADMIN'), settingController.clearCache);

export default router;
