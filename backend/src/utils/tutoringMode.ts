import type { TutoringMode } from '../generated/prisma/client.js';
import type { Mode } from '../types/tutoring.js';
const values = {
  online: 'ONLINE',
  inPerson: 'IN_PERSON',
  both: 'BOTH',
} as const satisfies Record<Mode, TutoringMode>;
const names = {
  ONLINE: 'online',
  IN_PERSON: 'inPerson',
  BOTH: 'both',
} as const;
export const toDatabaseMode = (mode: Mode) => values[mode];
export const toPublicMode = (mode: TutoringMode): Mode => names[mode];
/** Someone who offers both also matches a search for one of them. */
export const matchMode = (mode?: Mode) =>
  mode && mode !== 'both'
    ? { in: [values[mode], values.both] }
    : mode && values[mode];
