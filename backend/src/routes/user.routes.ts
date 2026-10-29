import { Router } from 'express';
import * as ctrl from '../controllers/user.controller';
import * as v from '../validators/user.validator';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';

import { handleAvatarUpload } from '../middlewares/upload.middleware';

const router = Router();

// User profile endpoints
router.get('/me', authenticate, ctrl.me);
router.put('/me', authenticate, v.updateProfile, validate, ctrl.updateMe);
router.put('/me/password', authenticate, v.changePassword, validate, ctrl.changePassword);
router.post('/me/avatar', authenticate, handleAvatarUpload, ctrl.uploadAvatar);

// Admin management endpoints
router.get('/', authenticate, authorize('ADMIN'), v.listUsers, validate, ctrl.list);
router.post('/', authenticate, authorize('ADMIN'), v.createUser, validate, ctrl.create);
router.get('/:id', authenticate, authorize('ADMIN'), v.getUserById, validate, ctrl.getById);
router.put('/:id', authenticate, authorize('ADMIN'), v.adminUpdateUser, validate, ctrl.adminUpdate);
router.patch('/:id/status', authenticate, authorize('ADMIN'), v.updateStatus, validate, ctrl.updateStatus);
router.delete('/:id', authenticate, authorize('ADMIN'), v.deleteUser, validate, ctrl.remove);

export default router;
