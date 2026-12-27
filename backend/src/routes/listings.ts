import { Router } from 'express';
import {
  contact,
  create,
  detail,
  list,
  related,
  remove,
  update,
} from '../controllers/listingController.js';
import {
  checkOwner,
  removeImage,
  upload,
} from '../controllers/imageController.js';
import { requireAuth } from '../middleware/auth.js';
import { receiveImages } from '../middleware/upload.js';
export const listingsRouter = Router();
listingsRouter.get('/', list);
listingsRouter.get('/:id', detail);
listingsRouter.get('/:id/related', related);
listingsRouter.get('/:id/contact', requireAuth, contact);
listingsRouter.post('/', requireAuth, create);
listingsRouter.patch('/:id', requireAuth, update);
listingsRouter.delete('/:id', requireAuth, remove);
listingsRouter.post(
  '/:id/images',
  requireAuth,
  checkOwner,
  receiveImages,
  upload,
);
listingsRouter.delete('/:id/images/:position', requireAuth, removeImage);
