import type { RequestHandler } from 'express';
import {
  createListing,
  deleteListing,
  findListings,
  getCategories,
  getContact,
  getListing,
  getRelatedListings,
  updateListing,
} from '../services/listingService.js';
import {
  parseListingInput,
  parseListingQuery,
  parseListingUpdate,
} from '../utils/listingInput.js';
type WithId = RequestHandler<{ id: string }>;
export const categories: RequestHandler = async (_request, response) => {
  response.json(await getCategories());
};
export const list: RequestHandler = async (request, response) => {
  response.json(await findListings(parseListingQuery(request.query)));
};
export const detail: WithId = async (request, response) => {
  response.json(await getListing(request.params.id));
};
export const related: WithId = async (request, response) => {
  response.json(await getRelatedListings(request.params.id));
};
export const contact: WithId = async (request, response) => {
  response.json(await getContact(request.params.id, response.locals.userId));
};
export const create: RequestHandler = async (request, response) => {
  const input = parseListingInput(request.body);
  response.status(201).json(await createListing(response.locals.userId, input));
};
export const update: WithId = async (request, response) => {
  const { userId } = response.locals;
  const input = parseListingUpdate(request.body);
  response.json(await updateListing(request.params.id, userId, input));
};
export const remove: WithId = async (request, response) => {
  await deleteListing(request.params.id, response.locals.userId);
  response.status(204).end();
};
