import { Router } from 'express';
import {
  create,
  detail,
  list,
  related,
  remove,
  update,
} from '../controllers/listingController.js';
import { requireAuth } from '../middleware/auth.js';
export const listingsRouter = Router();
listingsRouter.get('/', list);
listingsRouter.get('/:id', detail);
listingsRouter.get('/:id/related', related);
listingsRouter.post('/', requireAuth, create);
listingsRouter.patch('/:id', requireAuth, update);
listingsRouter.delete('/:id', requireAuth, remove);
