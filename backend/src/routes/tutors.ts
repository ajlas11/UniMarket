import { Router } from 'express';
import {
  listTutors,
  ownTutor,
  putTutor,
  removeTutor,
  tutorDetail,
} from '../controllers/tutoringController.js';
import { requireAuth } from '../middleware/auth.js';
export const tutorsRouter = Router();
tutorsRouter.get('/', listTutors);
tutorsRouter.get('/me', requireAuth, ownTutor);
tutorsRouter.put('/me', requireAuth, putTutor);
tutorsRouter.delete('/me', requireAuth, removeTutor);
tutorsRouter.get('/:id', tutorDetail);
