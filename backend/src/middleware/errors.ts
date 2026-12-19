import type { RequestHandler, ErrorRequestHandler } from 'express';
import { HttpError } from '../utils/httpError.js';
export const notFound: RequestHandler = (_request, response) => {
  response.status(404).json({ error: 'Vir ne obstaja.' });
};
export const handleError: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) return next(error);
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  const status = Number(error?.status);
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    response.status(status).json({ error: 'Neveljavna zahteva.' });
    return;
  }
  console.error(error);
  response.status(500).json({ error: 'Napaka strežnika.' });
};
