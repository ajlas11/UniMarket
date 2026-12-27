import { Router } from 'express';
import {
  helpRequestDetail,
  listHelpRequests,
  patchHelpRequest,
  postHelpRequest,
  removeHelpRequest,
} from '../controllers/tutoringController.js';
import { requireAuth } from '../middleware/auth.js';
export const helpRequestsRouter = Router();
helpRequestsRouter.get('/', listHelpRequests);
helpRequestsRouter.get('/:id', helpRequestDetail);
helpRequestsRouter.post('/', requireAuth, postHelpRequest);
helpRequestsRouter.patch('/:id', requireAuth, patchHelpRequest);
helpRequestsRouter.delete('/:id', requireAuth, removeHelpRequest);
