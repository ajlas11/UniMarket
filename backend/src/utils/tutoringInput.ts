import { HttpError } from './httpError.js';
import {
  maxInteger,
  readIdParam,
  readParam,
  readPriceParam,
} from './queryInput.js';
import type {
  HelpRequestInput,
  HelpRequestUpdate,
  InquiryInput,
  Mode,
  TutorInput,
  TutoringQuery,
} from '../types/tutoring.js';

const maxRate = 1000;
const maxSubjects = 10;
const modes = ['online', 'inPerson', 'both'] as const;
type Body = Record<string, unknown>;

function readText(value: unknown, label: string, limit: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.includes('\0'))
    throw new HttpError(400, `${label}: obvezen podatek.`);
  if (text.length > limit)
    throw new HttpError(400, `${label}: največ ${limit} znakov.`);
  return text;
}
const readSubject = (value: unknown) =>
  readText(value, 'Predmet', 80).replace(/\s+/gu, ' ');

function readRate(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > maxRate ||
    Number(value.toFixed(2)) !== value
  )
    throw new HttpError(
      400,
      'Cena na uro mora biti med 0 in 1000 € z največ dvema decimalkama.',
    );
  return value;
}

function readMode(value: unknown): Mode {
  const mode = modes.find((item) => item === value);
  if (!mode) throw new HttpError(400, 'Izberite način izvedbe.');
  return mode;
}

function readSubjects(value: unknown): string[] {
  if (!Array.isArray(value) || !value.length || value.length > maxSubjects)
    throw new HttpError(400, 'Vnesite od 1 do 10 predmetov.');
  // Different capitalization of the same subject counts once.
  const subjects = new Map<string, string>();
  for (const item of value) {
    const name = readSubject(item);
    const key = name.toLocaleLowerCase('sl-SI');
    if (!subjects.has(key)) subjects.set(key, name);
  }
  return [...subjects.values()];
}

export function parseTutorInput(body: unknown): TutorInput {
  const data = (body ?? {}) as Body;
  const { studyYear = null, languages = '', active = true } = data;
  if (
    studyYear !== null &&
    (!Number.isInteger(studyYear) ||
      Number(studyYear) < 1 ||
      Number(studyYear) > 10)
  )
    throw new HttpError(400, 'Letnik mora biti od 1 do 10.');
  if (typeof active !== 'boolean')
    throw new HttpError(400, 'Polje "active" mora biti true ali false.');
  return {
    bio: readText(data.bio, 'Opis', 2000),
    faculty: readText(data.faculty, 'Fakulteta', 120),
    studyYear: studyYear as number | null,
    languages: languages === '' ? '' : readText(languages, 'Jeziki', 120),
    hourlyRate: readRate(data.hourlyRate),
    mode: readMode(data.mode),
    active,
    subjects: readSubjects(data.subjects),
  };
}

export function parseHelpRequestInput(body: unknown): HelpRequestInput {
  const data = (body ?? {}) as Body;
  return {
    subject: readSubject(data.subject),
    description: readText(data.description, 'Opis', 2000),
    mode: readMode(data.mode),
    budget: data.budget == null ? null : readRate(data.budget),
  };
}

export function parseHelpRequestUpdate(body: unknown): HelpRequestUpdate {
  const data = (body ?? {}) as Body;
  const update: HelpRequestUpdate = {};
  if (data.subject !== undefined) update.subject = readSubject(data.subject);
  if (data.description !== undefined)
    update.description = readText(data.description, 'Opis', 2000);
  if (data.mode !== undefined) update.mode = readMode(data.mode);
  if (data.budget !== undefined)
    update.budget = data.budget === null ? null : readRate(data.budget);
  if (data.open !== undefined) {
    if (typeof data.open !== 'boolean')
      throw new HttpError(400, 'Polje "open" mora biti true ali false.');
    update.open = data.open;
  }
  if (!Object.keys(update).length)
    throw new HttpError(400, 'Ni podatkov za posodobitev.');
  return update;
}

export function parseInquiryInput(body: unknown): InquiryInput {
  const data = (body ?? {}) as Body;
  const { tutorId, helpRequestId } = data;
  const message = readText(data.message, 'Sporočilo', 1000);
  if (typeof helpRequestId === 'string' && tutorId === undefined)
    return { helpRequestId, message };
  if (
    helpRequestId === undefined &&
    Number.isInteger(tutorId) &&
    Number(tutorId) > 0 &&
    Number(tutorId) <= maxInteger
  )
    return {
      tutorId: Number(tutorId),
      subject: readSubject(data.subject),
      message,
    };
  throw new HttpError(400, 'Izberite tutorja ali objavo.');
}

export function parseInquiryAnswer(body: unknown): 'ACCEPTED' | 'DECLINED' {
  const status = (body as Body | undefined)?.status;
  if (status === 'accepted') return 'ACCEPTED';
  if (status === 'declined') return 'DECLINED';
  throw new HttpError(400, 'Odgovor mora biti "accepted" ali "declined".');
}

export function parseTutoringQuery(query: Body): TutoringQuery {
  const mode = readParam(query, 'mode');
  return {
    q: readParam(query, 'q').replace(/\s+/gu, ' '),
    mode: mode ? readMode(mode) : undefined,
    maxRate: readPriceParam(query, 'maxRate'),
    author: readIdParam(query, 'author', maxInteger),
    page: readIdParam(query, 'page', 1_000_000) ?? 1,
  };
}
