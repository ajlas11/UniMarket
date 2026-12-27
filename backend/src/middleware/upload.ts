import type { RequestHandler } from 'express';
import multer from 'multer';
import { maxImageBytes, maxImages } from '../config/uploads.js';
import { HttpError } from '../utils/httpError.js';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxImageBytes, files: maxImages, fields: 0 },
}).array('images', maxImages);
export const receiveImages: RequestHandler = (request, response, next) => {
  upload(request, response, (error: unknown) => {
    if (error instanceof multer.MulterError)
      next(
        new HttpError(
          400,
          'Naložite lahko največ 5 slik, vsaka je lahko velika do 5 MB.',
        ),
      );
    else if (error) next(new HttpError(400, 'Slik ni bilo mogoče prebrati.'));
    else next();
  });
};
