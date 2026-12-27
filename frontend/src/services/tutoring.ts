import { ApiError, getJson } from './api.ts';
import { session } from './session.ts';
export const modes = ['online', 'inPerson', 'both'] as const;
export type Mode = (typeof modes)[number];
export const maxRate = 1000;
export type TutorInput = {
  bio: string;
  faculty: string;
  studyYear: number | null;
  languages: string;
  hourlyRate: number;
  mode: Mode;
  active: boolean;
  subjects: string[];
};
export type Tutor = TutorInput & { id: number; name: string };
export type HelpRequestInput = {
  subject: string;
  description: string;
  mode: Mode;
  budget: number | null;
};
export type HelpRequest = HelpRequestInput & {
  id: string;
  open: boolean;
  author: { id: number; name: string };
  createdAt: string;
};
export type Inquiry = {
  id: string;
  subject: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  helpRequestId: string | null;
  createdAt: string;
  person: {
    id: number;
    name: string;
    contact: { email: string; phone: string | null } | null;
  };
};
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};
export type InquiryInput = { message: string } & (
  { tutorId: number; subject: string } | { helpRequestId: string }
);

/** Parses a price per hour. Returns undefined for invalid input. */
export function parseRate(text: string): number | undefined {
  const value = text.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > maxRate)
    return undefined;
  return Number(value);
}
/** Splits subjects by commas and drops repeated names. */
export function parseSubjects(text: string): string[] {
  const subjects = new Map<string, string>();
  for (const part of text.split(',')) {
    const name = part.trim().replace(/\s+/gu, ' ');
    const key = name.toLocaleLowerCase('sl-SI');
    if (name && !subjects.has(key)) subjects.set(key, name);
  }
  return [...subjects.values()];
}
/** Keeps only valid page parameters so a malformed URL shows all results. */
export function tutoringQuery(params: URLSearchParams): string {
  const query = new URLSearchParams();
  const q = (params.get('q') ?? '').trim();
  const mode = params.get('mode') ?? '';
  const rate = parseRate(params.get('maxRate') ?? '');
  const page = params.get('page') ?? '';
  if (q) query.set('q', q);
  if (mode === 'online' || mode === 'inPerson') query.set('mode', mode);
  if (rate !== undefined) query.set('maxRate', String(rate));
  if (/^[1-9]\d{0,5}$/.test(page) && page !== '1') query.set('page', page);
  return query.toString();
}

async function orMissing<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export const loadTutors = (query: string, signal: AbortSignal) =>
  getJson<Page<Tutor>>('/tutors?' + query, signal);
export const loadTutor = (id: string, signal: AbortSignal) =>
  orMissing(getJson<Tutor>('/tutors/' + encodeURIComponent(id), signal));
export const loadOwnTutor = async (_user: string, signal: AbortSignal) =>
  (await session.request<{ tutor: Tutor | null }>('/tutors/me', { signal }))
    .tutor;
export const saveTutor = (body: TutorInput) =>
  session.request<{ tutor: Tutor }>('/tutors/me', { method: 'PUT', body });
export const deleteTutor = () =>
  session.request<void>('/tutors/me', { method: 'DELETE' });

const requestPath = (id: string) => '/help-requests/' + encodeURIComponent(id);
export const loadHelpRequests = (query: string, signal: AbortSignal) =>
  getJson<Page<HelpRequest>>('/help-requests?' + query, signal);
export const loadHelpRequest = async (
  id: string | undefined,
  signal: AbortSignal,
) => (id ? orMissing(getJson<HelpRequest>(requestPath(id), signal)) : null);
export const saveHelpRequest = (
  id: string | undefined,
  body: HelpRequestInput,
) =>
  session.request<HelpRequest>(id ? requestPath(id) : '/help-requests', {
    method: id ? 'PATCH' : 'POST',
    body,
  });
export const setHelpRequestOpen = (id: string, open: boolean) =>
  session.request<HelpRequest>(requestPath(id), {
    method: 'PATCH',
    body: { open },
  });
export const deleteHelpRequest = (id: string) =>
  session.request<void>(requestPath(id), { method: 'DELETE' });

export const loadInquiries = (_user: string, signal: AbortSignal) =>
  session.request<{ received: Inquiry[]; sent: Inquiry[] }>('/inquiries', {
    signal,
  });
export const sendInquiry = (body: InquiryInput) =>
  session.request<Inquiry>('/inquiries', { method: 'POST', body });
export const answerInquiry = (id: string, status: 'accepted' | 'declined') =>
  session.request<Inquiry>('/inquiries/' + id, {
    method: 'PATCH',
    body: { status },
  });
export const cancelInquiry = (id: string) =>
  session.request<void>('/inquiries/' + id, { method: 'DELETE' });
