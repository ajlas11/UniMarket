import { fileURLToPath } from 'node:url';
// Resolves to backend/uploads from both src and dist.
export const uploadsDirectory =
  process.env.UPLOADS_DIR ??
  fileURLToPath(new URL('../../uploads', import.meta.url));
export const maxImages = 5;
export const maxImageBytes = 5 * 1024 * 1024;
