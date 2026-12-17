import type { RequestHandler, ErrorRequestHandler } from 'express';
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
  const status = Number(error?.status);
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    response.status(status).json({ error: 'Neveljavna zahteva.' });
    return;
  }
  console.error(error);
  response.status(500).json({ error: 'Napaka strežnika.' });
};
