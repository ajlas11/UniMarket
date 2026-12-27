import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { getUserById, publicFields } from './authService.js';
import type { PublicUser } from '../types/auth.js';

interface ProfileInput {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
}

function readName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name.length > 100 || name.includes('\0'))
    throw new HttpError(400, 'Ime in priimek morata imeti od 1 do 100 znakov.');
  return name;
}

function readPhone(value: unknown): string | null {
  if (value === null) return null;
  const phone = typeof value === 'string' ? value.trim() : undefined;
  if (phone === '') return null;
  if (
    phone === undefined ||
    !/^\+?[0-9 ()-]{6,20}$/.test(phone) ||
    phone.replace(/\D/g, '').length < 6
  )
    throw new HttpError(400, 'Telefonska številka ni veljavna.');
  return phone;
}

export function parseProfileInput(body: unknown): ProfileInput {
  const data = (body ?? {}) as Record<string, unknown>;
  const input: ProfileInput = {};
  if (data.firstName !== undefined) input.firstName = readName(data.firstName);
  if (data.lastName !== undefined) input.lastName = readName(data.lastName);
  if (data.phone !== undefined) input.phone = readPhone(data.phone);
  if (!Object.keys(input).length)
    throw new HttpError(400, 'Ni podatkov za posodobitev.');
  return input;
}

export async function updateProfile(
  userId: number,
  input: ProfileInput,
): Promise<PublicUser> {
  await getUserById(userId);
  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: publicFields,
  });
}
