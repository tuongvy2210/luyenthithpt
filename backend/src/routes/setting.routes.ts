import { Router } from 'express';
import * as settingController from '../controllers/setting.controller';

const router = Router();

// GET /api/settings/public (Thong tin thuong hieu, banner, logo cho client)
router.get('/public', settingController.getPublicSettings);

export default router;

