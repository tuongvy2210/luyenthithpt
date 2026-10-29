import { Router } from 'express';
import * as ctrl from '../controllers/mail.controller';
import * as v from '../validators/mail.validator';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

// POST /api/mail/test (ADMIN)
router.post('/test', authenticate, authorize('ADMIN'), v.sendTestMail, validate, ctrl.testSendMail);

export default router;
