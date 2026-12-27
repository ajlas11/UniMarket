import { Router } from 'express';
import { updateMe } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';
export const usersRouter = Router();
usersRouter.patch('/me', requireAuth, updateMe);
