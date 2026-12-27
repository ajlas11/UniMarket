import type { RequestHandler } from 'express';
import {
  addFavorite,
  getFavorites,
  removeFavorite,
} from '../services/favoriteService.js';
type WithListing = RequestHandler<{ listingId: string }>;
export const list: RequestHandler = async (_request, response) => {
  response.json(await getFavorites(response.locals.userId));
};
export const add: WithListing = async (request, response) => {
  await addFavorite(response.locals.userId, request.params.listingId);
  response.status(204).end();
};
export const remove: WithListing = async (request, response) => {
  await removeFavorite(response.locals.userId, request.params.listingId);
  response.status(204).end();
};
