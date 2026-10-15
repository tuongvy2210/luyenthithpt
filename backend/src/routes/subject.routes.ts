import { Router } from 'express';
import * as subjectController from '../controllers/subject.controller';
import * as v from '../validators/exam.validator';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

const router = Router();

// GET /api/subjects (Public)
router.get('/', subjectController.getSubjects);

// Admin endpoints
router.post('/', authenticate, authorize('ADMIN'), v.createSubject, validate, subjectController.createSubject);
router.put('/:code', authenticate, authorize('ADMIN'), v.updateSubject, validate, subjectController.updateSubject);
router.delete('/:code', authenticate, authorize('ADMIN'), v.deleteSubject, validate, subjectController.deleteSubject);

export default router;
