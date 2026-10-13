import { Router } from 'express';
import * as subjectController from '../controllers/subject.controller';

const router = Router();

// GET /api/subjects (Public)
router.get('/', subjectController.getSubjects);

export default router;
