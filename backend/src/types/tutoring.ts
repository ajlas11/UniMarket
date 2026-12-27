export type Mode = 'online' | 'inPerson' | 'both';
export interface TutorInput {
  bio: string;
  faculty: string;
  studyYear: number | null;
  languages: string;
  hourlyRate: number;
  mode: Mode;
  active: boolean;
  subjects: string[];
}
export interface PublicTutor extends TutorInput {
  id: number;
  name: string;
}
export interface HelpRequestInput {
  subject: string;
  description: string;
  mode: Mode;
  budget: number | null;
}
export type HelpRequestUpdate = Partial<HelpRequestInput> & { open?: boolean };
export interface PublicHelpRequest extends HelpRequestInput {
  id: string;
  open: boolean;
  author: { id: number; name: string };
  createdAt: Date;
}
export interface TutoringQuery {
  q: string;
  mode?: Mode;
  maxRate?: number;
  author?: number;
  page: number;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
export type InquiryInput = { message: string } & (
  { tutorId: number; subject: string } | { helpRequestId: string }
);
export interface PublicInquiry {
  id: string;
  subject: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  helpRequestId: string | null;
  createdAt: Date;
  person: {
    id: number;
    name: string;
    /** Present only after the recipient accepts. */
    contact: { email: string; phone: string | null } | null;
  };
}
