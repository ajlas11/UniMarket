import { Router } from 'express';
import { categories } from '../controllers/listingController.js';
export const categoriesRouter = Router();
categoriesRouter.get('/', categories);
