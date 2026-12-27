import express from 'express';
import cors from 'cors';
import { frontendOrigin } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { listingsRouter } from './routes/listings.js';
import { categoriesRouter } from './routes/categories.js';
import { authRouter } from './routes/auth.js';
import { favoritesRouter } from './routes/favorites.js';
import { helpRequestsRouter } from './routes/helpRequests.js';
import { inquiriesRouter } from './routes/inquiries.js';
import { tutorsRouter } from './routes/tutors.js';
import { usersRouter } from './routes/users.js';
import { uploadsDirectory } from './config/uploads.js';
import { notFound, handleError } from './middleware/errors.js';
export const app = express();
app.use(cors({ origin: frontendOrigin }));
app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/listings', listingsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/tutors', tutorsRouter);
app.use('/api/help-requests', helpRequestsRouter);
app.use('/api/inquiries', inquiriesRouter);
// File names are random and never reused, so browsers can cache them.
app.use(
  '/uploads',
  express.static(uploadsDirectory, {
    index: false,
    immutable: true,
    maxAge: '30d',
    setHeaders: (response) => {
      response.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }),
);
app.use(notFound);
app.use(handleError);
