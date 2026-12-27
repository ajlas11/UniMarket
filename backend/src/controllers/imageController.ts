import type { RequestHandler } from 'express';
import { addImages, deleteImage } from '../services/imageService.js';
import { requireOwner } from '../services/listingService.js';
/** Rejects other users before their files are read. */
export const checkOwner: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  await requireOwner(request.params.id, response.locals.userId);
  next();
};
export const upload: RequestHandler<{ id: string }> = async (
  request,
  response,
) => {
  const files = Array.isArray(request.files) ? request.files : [];
  const contents = files.map((file) => file.buffer);
  const { userId } = response.locals;
  response.json(await addImages(request.params.id, userId, contents));
};
export const removeImage: RequestHandler<{
  id: string;
  position: string;
}> = async (request, response) => {
  const { id, position } = request.params;
  const index = /^\d$/.test(position) ? Number(position) : -1;
  await deleteImage(id, response.locals.userId, index);
  response.status(204).end();
};
