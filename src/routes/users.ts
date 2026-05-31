import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { authenticate, requireRole } from '../middleware/authenticate';

const router = Router();
const ctrl = new UserController();

// Public
router.post('/register', ctrl.register);

// Authenticated
router.get('/', authenticate, requireRole('admin'), ctrl.list);
router.get('/:id', authenticate, ctrl.getById);
router.patch('/:id', authenticate, ctrl.update);
router.delete('/:id', authenticate, requireRole('admin'), ctrl.remove);

export default router;
