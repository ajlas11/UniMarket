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
import { uuidPattern } from './listingService.js';
import { pageSize } from './tutorService.js';
import type {
  HelpRequestInput,
  HelpRequestUpdate,
  Page,
  PublicHelpRequest,
  TutoringQuery,
} from '../types/tutoring.js';

const requestFields = {
  id: true,
  subject: true,
  description: true,
  mode: true,
  budgetCents: true,
  status: true,
  createdAt: true,
  author: { select: { id: true, firstName: true } },
} satisfies Prisma.HelpRequestSelect;
type RequestRow = Prisma.HelpRequestGetPayload<{
  select: typeof requestFields;
}>;

function toPublic(row: RequestRow): PublicHelpRequest {
  const { budgetCents, mode, status, author, ...rest } = row;
  return {
    ...rest,
    mode: toPublicMode(mode),
    budget: budgetCents === null ? null : budgetCents / 100,
    open: status === 'OPEN',
    author: { id: author.id, name: author.firstName },
  };
}
const toCents = (budget?: number | null) =>
  budget == null ? budget : Math.round(budget * 100);

async function requireAuthor(id: string, userId: number): Promise<void> {
  const row = uuidPattern.test(id)
    ? await prisma.helpRequest.findUnique({
        where: { id },
        select: { authorId: true },
      })
    : null;
  if (!row) throw new HttpError(404, 'Objava ne obstaja.');
  if (row.authorId !== userId)
    throw new HttpError(403, 'Spreminjate lahko samo svoje objave.');
}

export async function findHelpRequests(
  query: TutoringQuery,
): Promise<Page<PublicHelpRequest>> {
  const text = { contains: escapeLike(query.q), mode: 'insensitive' } as const;
  const where: Prisma.HelpRequestWhereInput = {
    // An author's own page also shows closed requests.
    ...(query.author === undefined
      ? { status: 'OPEN' }
      : { authorId: query.author }),
    // Requests that accept both also match a search for one of them.
    mode: matchMode(query.mode),
    ...(query.q && { OR: [{ subject: text }, { description: text }] }),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.helpRequest.count({ where }),
    prisma.helpRequest.findMany({
      where,
      select: requestFields,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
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

export async function getHelpRequest(id: string): Promise<PublicHelpRequest> {
  const row = uuidPattern.test(id)
    ? await prisma.helpRequest.findUnique({
        where: { id },
        select: requestFields,
      })
    : null;
  if (!row) throw new HttpError(404, 'Objava ne obstaja.');
  return toPublic(row);
}

export async function createHelpRequest(
  userId: number,
  { budget, mode, ...input }: HelpRequestInput,
): Promise<PublicHelpRequest> {
  await getUserById(userId);
  const row = await prisma.helpRequest.create({
    data: {
      ...input,
      mode: toDatabaseMode(mode),
      budgetCents: toCents(budget),
      authorId: userId,
    },
    select: requestFields,
  });
  return toPublic(row);
}

export async function updateHelpRequest(
  id: string,
  userId: number,
  { budget, mode, open, ...input }: HelpRequestUpdate,
): Promise<PublicHelpRequest> {
  await requireAuthor(id, userId);
  const row = await prisma.helpRequest.update({
    where: { id, authorId: userId },
    data: {
      ...input,
      mode: mode && toDatabaseMode(mode),
      budgetCents: toCents(budget),
      status: open === undefined ? undefined : open ? 'OPEN' : 'CLOSED',
    },
    select: requestFields,
  });
  return toPublic(row);
}

export async function deleteHelpRequest(
  id: string,
  userId: number,
): Promise<void> {
  await requireAuthor(id, userId);
  // Answered offers stay visible to both people. Unanswered ones expire.
  await prisma.$transaction([
    prisma.inquiry.deleteMany({
      where: { helpRequestId: id, status: 'PENDING' },
    }),
    prisma.helpRequest.deleteMany({ where: { id, authorId: userId } }),
  ]);
}
