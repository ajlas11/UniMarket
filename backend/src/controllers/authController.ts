import type { RequestHandler } from 'express';
import {
  parseRegisterInput,
  parseLoginInput,
  registerUser,
  loginUser,
  getUserById,
} from '../services/authService.js';
export const register: RequestHandler = async (request, response) => {
  const result = await registerUser(parseRegisterInput(request.body));
  response.status(201).json(result);
};
export const login: RequestHandler = async (request, response) => {
  const result = await loginUser(parseLoginInput(request.body));
  response.json(result);
};
export const me: RequestHandler = async (_request, response) => {
  const user = await getUserById(response.locals.userId);
  response.json({ user });
};
