import { Router } from 'express';
import * as ctrl from '../controllers/mail.controller';
import * as v from '../validators/mail.validator';
import validate from '../middlewares/validate.middleware';

const router = Router();

// POST /api/mail/test
router.post('/test', v.sendTestMail, validate, ctrl.testSendMail);

export default router;
