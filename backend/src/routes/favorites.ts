import { Router } from 'express';
import { add, list, remove } from '../controllers/favoriteController.js';
import { requireAuth } from '../middleware/auth.js';
export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);
favoritesRouter.get('/', list);
favoritesRouter.put('/:listingId', add);
favoritesRouter.delete('/:listingId', remove);
