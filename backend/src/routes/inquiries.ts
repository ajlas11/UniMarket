import { Router } from 'express';
import {
  listInquiries,
  patchInquiry,
  postInquiry,
  removeInquiry,
} from '../controllers/tutoringController.js';
import { requireAuth } from '../middleware/auth.js';
export const inquiriesRouter = Router();
inquiriesRouter.use(requireAuth);
inquiriesRouter.get('/', listInquiries);
inquiriesRouter.post('/', postInquiry);
inquiriesRouter.patch('/:id', patchInquiry);
inquiriesRouter.delete('/:id', removeInquiry);
