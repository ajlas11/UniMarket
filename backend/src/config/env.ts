import 'dotenv/config';
export const port = Number(process.env.PORT ?? 3000);
export const frontendOrigin =
  process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';
export const databaseUrl = process.env.DATABASE_URL ?? '';
export const jwtSecret = process.env.JWT_SECRET ?? '';
export const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '7d';
