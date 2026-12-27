import type { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../utils/prisma.js';
import { HttpError } from '../utils/httpError.js';
import { getUserById } from './authService.js';
import { uuidPattern } from './listingService.js';
import type { InquiryInput, PublicInquiry } from '../types/tutoring.js';

// Limits unwanted messages from one account.
const maxPending = 20;
const personFields = {
  select: { id: true, firstName: true, email: true, phone: true },
} as const;
const inquiryFields = {
  id: true,
  subject: true,
  message: true,
  status: true,
  helpRequestId: true,
  createdAt: true,
  sender: personFields,
  recipient: personFields,
} satisfies Prisma.InquirySelect;
type InquiryRow = Prisma.InquiryGetPayload<{ select: typeof inquiryFields }>;
const statuses = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
} as const;

/** Shows the other person. Contact details require an accepted inquiry. */
function toPublic(row: InquiryRow, userId: number): PublicInquiry {
  const { sender, recipient, status, ...rest } = row;
  const person = sender.id === userId ? recipient : sender;
  return {
    ...rest,
    status: statuses[status],
    person: {
      id: person.id,
      name: person.firstName,
      contact:
        status === 'ACCEPTED'
          ? { email: person.email, phone: person.phone }
          : null,
    },
  };
}

export async function getInquiries(userId: number) {
  await getUserById(userId);
  const load = (where: Prisma.InquiryWhereInput) =>
    prisma.inquiry.findMany({
      where,
      select: inquiryFields,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 100,
    });
  const [received, sent] = await prisma.$transaction([
    load({ recipientId: userId }),
    load({ senderId: userId }),
  ]);
  return {
    received: received.map((row) => toPublic(row, userId)),
    sent: sent.map((row) => toPublic(row, userId)),
  };
}

async function findTarget(input: InquiryInput) {
  if ('tutorId' in input) {
    const tutor = await prisma.tutorProfile.findUnique({
      where: { userId: input.tutorId, active: true },
      select: { userId: true },
    });
    if (!tutor) throw new HttpError(404, 'Tutor ne obstaja.');
    return {
      recipientId: tutor.userId,
      helpRequestId: null,
      subject: input.subject,
    };
  }
  const request = uuidPattern.test(input.helpRequestId)
    ? await prisma.helpRequest.findUnique({
        where: { id: input.helpRequestId, status: 'OPEN' },
        select: { id: true, authorId: true, subject: true },
      })
    : null;
  if (!request) throw new HttpError(404, 'Objava ne obstaja ali je zaprta.');
  return {
    recipientId: request.authorId,
    helpRequestId: request.id,
    subject: request.subject,
  };
}

export async function createInquiry(
  userId: number,
  input: InquiryInput,
): Promise<PublicInquiry> {
  await getUserById(userId);
  const target = await findTarget(input);
  if (target.recipientId === userId)
    throw new HttpError(400, 'Sebi ne morete poslati povpraševanja.');
  const row = await prisma.$transaction(async (tx) => {
    // Lock the sender so parallel requests cannot create duplicates.
    await tx.$queryRaw`SELECT 1 FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    const pending = await tx.inquiry.findMany({
      where: { senderId: userId, status: 'PENDING' },
      select: { recipientId: true, helpRequestId: true },
    });
    if (
      pending.some(
        (item) =>
          item.recipientId === target.recipientId &&
          item.helpRequestId === target.helpRequestId,
      )
    )
      throw new HttpError(409, 'Povpraševanje že čaka na odgovor.');
    if (pending.length >= maxPending)
      throw new HttpError(429, 'Preveč povpraševanj čaka na odgovor.');
    return tx.inquiry.create({
      data: { ...target, message: input.message, senderId: userId },
      select: inquiryFields,
    });
  });
  return toPublic(row, userId);
}

export async function answerInquiry(
  id: string,
  userId: number,
  status: 'ACCEPTED' | 'DECLINED',
): Promise<PublicInquiry> {
  if (!uuidPattern.test(id))
    throw new HttpError(404, 'Povpraševanje ne obstaja.');
  // The condition makes the first answer final.
  const { count } = await prisma.inquiry.updateMany({
    where: { id, recipientId: userId, status: 'PENDING' },
    data: { status, respondedAt: new Date() },
  });
  const row = await prisma.inquiry.findUnique({
    where: { id, recipientId: userId },
    select: inquiryFields,
  });
  // Other people's inquiries look the same as missing ones.
  if (!row) throw new HttpError(404, 'Povpraševanje ne obstaja.');
  if (!count) throw new HttpError(409, 'Na povpraševanje ste že odgovorili.');
  return toPublic(row, userId);
}

export async function cancelInquiry(id: string, userId: number): Promise<void> {
  const { count } = uuidPattern.test(id)
    ? await prisma.inquiry.deleteMany({
        where: { id, senderId: userId, status: 'PENDING' },
      })
    : { count: 0 };
  if (!count)
    throw new HttpError(404, 'Povpraševanje ne obstaja ali je že odgovorjeno.');
}
