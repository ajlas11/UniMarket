import type { RequestHandler } from 'express';
import { verifyToken } from '../services/authService.js';
import { HttpError } from '../utils/httpError.js';
export const requireAuth: RequestHandler = (request, response, next) => {
  const header = request.get('Authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token)
    throw new HttpError(401, 'Za to dejanje se morate prijaviti.');
  response.locals.userId = verifyToken(token);
  next();
};
