import type { RequestHandler } from 'express';
import { parseProfileInput, updateProfile } from '../services/userService.js';
export const updateMe: RequestHandler = async (request, response) => {
  const input = parseProfileInput(request.body);
  const user = await updateProfile(response.locals.userId, input);
  response.json({ user });
};
