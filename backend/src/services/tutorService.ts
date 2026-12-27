import type { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { escapeLike } from '../utils/queryInput.js';
import {
  matchMode,
  toDatabaseMode,
  toPublicMode,
} from '../utils/tutoringMode.js';
import { getUserById } from './authService.js';
import type {
  Page,
  PublicTutor,
  TutorInput,
  TutoringQuery,
} from '../types/tutoring.js';

export const pageSize = 12;
const tutorFields = {
  userId: true,
  bio: true,
  faculty: true,
  studyYear: true,
  languages: true,
  hourlyRateCents: true,
  mode: true,
  active: true,
  subjects: { select: { name: true }, orderBy: { id: 'asc' } },
  user: { select: { firstName: true } },
} satisfies Prisma.TutorProfileSelect;
type TutorRow = Prisma.TutorProfileGetPayload<{ select: typeof tutorFields }>;

function toPublic(row: TutorRow): PublicTutor {
  const { userId, user, hourlyRateCents, mode, subjects, ...rest } = row;
  return {
    ...rest,
    id: userId,
    name: user.firstName,
    hourlyRate: hourlyRateCents / 100,
    mode: toPublicMode(mode),
    subjects: subjects.map(({ name }) => name),
  };
}

export async function findTutors(
  query: TutoringQuery,
): Promise<Page<PublicTutor>> {
  const text = { contains: escapeLike(query.q), mode: 'insensitive' } as const;
  const where: Prisma.TutorProfileWhereInput = {
    active: true,
    mode: matchMode(query.mode),
    hourlyRateCents: {
      lte:
        query.maxRate === undefined
          ? undefined
          : Math.round(query.maxRate * 100),
    },
    ...(query.q && {
      OR: [
        { subjects: { some: { name: text } } },
        { faculty: text },
        { bio: text },
      ],
    }),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.tutorProfile.count({ where }),
    prisma.tutorProfile.findMany({
      where,
      select: tutorFields,
      orderBy: [{ createdAt: 'desc' }, { userId: 'asc' }],
      skip: (query.page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    items: rows.map(toPublic),
    total,
    page: query.page,
    pages: Math.ceil(total / pageSize),
  };
}

export async function getTutor(id: number): Promise<PublicTutor> {
  const row = await prisma.tutorProfile.findUnique({
    where: { userId: id, active: true },
    select: tutorFields,
  });
  if (!row) throw new HttpError(404, 'Tutor ne obstaja.');
  return toPublic(row);
}

/** Returns the user's own profile, including a hidden one. */
export async function getOwnTutor(userId: number): Promise<PublicTutor | null> {
  await getUserById(userId);
  const row = await prisma.tutorProfile.findUnique({
    where: { userId },
    select: tutorFields,
  });
  return row && toPublic(row);
}

export async function saveTutor(
  userId: number,
  input: TutorInput,
): Promise<PublicTutor> {
  await getUserById(userId);
  const { subjects, hourlyRate, mode, ...rest } = input;
  const data = {
    ...rest,
    hourlyRateCents: Math.round(hourlyRate * 100),
    mode: toDatabaseMode(mode),
  };
  const create = subjects.map((name) => ({ name }));
  const row = await prisma.tutorProfile.upsert({
    where: { userId },
    create: { ...data, userId, subjects: { create } },
    update: { ...data, subjects: { deleteMany: {}, create } },
    select: tutorFields,
  });
  return toPublic(row);
}

export async function deleteTutor(userId: number): Promise<void> {
  await prisma.tutorProfile.deleteMany({ where: { userId } });
}
