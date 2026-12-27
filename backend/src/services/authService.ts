import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { jwtSecret, jwtExpiresIn } from '../config/env.js';
import type { AuthResult, PublicUser } from '../types/auth.js';

const saltRounds = 12;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Account fields that are safe to return to the account owner. */
export const publicFields = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  createdAt: true,
} as const;

interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}
interface LoginInput {
  email: string;
  password: string;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function getSecret(): string {
  if (!jwtSecret) throw new Error('JWT_SECRET is not set.');
  return jwtSecret;
}

function createToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, getSecret(), {
    expiresIn: jwtExpiresIn as SignOptions['expiresIn'],
  });
}

export function parseRegisterInput(body: unknown): RegisterInput {
  const data = (body ?? {}) as Record<string, unknown>;
  const input = {
    email: readString(data.email).toLowerCase(),
    password: typeof data.password === 'string' ? data.password : '',
    firstName: readString(data.firstName),
    lastName: readString(data.lastName),
  };
  if (!input.email || !input.password || !input.firstName || !input.lastName)
    throw new HttpError(400, 'Izpolnite vsa obvezna polja.');
  if (!emailPattern.test(input.email) || input.email.length > 254)
    throw new HttpError(400, 'E-poštni naslov ni veljaven.');
  if (input.password.length < 8 || input.password.length > 72)
    throw new HttpError(400, 'Geslo mora imeti od 8 do 72 znakov.');
  if (input.firstName.length > 100 || input.lastName.length > 100)
    throw new HttpError(
      400,
      'Ime in priimek sta lahko dolga največ 100 znakov.',
    );
  return input;
}

export function parseLoginInput(body: unknown): LoginInput {
  const data = (body ?? {}) as Record<string, unknown>;
  const input = {
    email: readString(data.email).toLowerCase(),
    password: typeof data.password === 'string' ? data.password : '',
  };
  if (!input.email || !input.password)
    throw new HttpError(400, 'Vnesite e-poštni naslov in geslo.');
  return input;
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) throw new HttpError(409, 'Ta e-poštni naslov je že v uporabi.');
  const passwordHash = await bcrypt.hash(input.password, saltRounds);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
    },
    select: publicFields,
  });
  return { token: createToken(user.id), user };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const valid = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : false;
  if (!user || !valid)
    throw new HttpError(401, 'Napačen e-poštni naslov ali geslo.');
  const { id, email, firstName, lastName, phone, createdAt } = user;
  return {
    token: createToken(id),
    user: { id, email, firstName, lastName, phone, createdAt },
  };
}

export function verifyToken(token: string): number {
  try {
    const payload = jwt.verify(token, getSecret());
    const userId = Number(typeof payload === 'string' ? NaN : payload.sub);
    if (!Number.isInteger(userId)) throw new Error('Invalid subject.');
    return userId;
  } catch {
    throw new HttpError(401, 'Prijava ni veljavna ali je potekla.');
  }
}

export async function getUserById(userId: number): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicFields,
  });
  if (!user) throw new HttpError(401, 'Prijava ni veljavna ali je potekla.');
  return user;
}
