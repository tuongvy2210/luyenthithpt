import { Router } from 'express';
import * as topicController from '../controllers/topic.controller';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import * as v from '../validators/topic.validator';

const router = Router();

// GET /api/topics?subject=TOAN (công khai – khách chưa đăng nhập vẫn xem được)
router.get('/', v.getTopics, validate, topicController.getTopics);

// POST /api/topics (ADMIN)
router.post('/', authenticate, authorize('ADMIN'), v.createTopic, validate, topicController.createTopic);

// PUT /api/topics/:id (ADMIN)
router.put('/:id', authenticate, authorize('ADMIN'), v.updateTopic, validate, topicController.updateTopic);

// DELETE /api/topics/:id (ADMIN)
router.delete('/:id', authenticate, authorize('ADMIN'), v.deleteTopic, validate, topicController.deleteTopic);

export default router;
