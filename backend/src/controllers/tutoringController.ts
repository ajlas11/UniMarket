import type { RequestHandler } from 'express';
import {
  createHelpRequest,
  deleteHelpRequest,
  findHelpRequests,
  getHelpRequest,
  updateHelpRequest,
} from '../services/helpRequestService.js';
import {
  answerInquiry,
  cancelInquiry,
  createInquiry,
  getInquiries,
} from '../services/inquiryService.js';
import {
  deleteTutor,
  findTutors,
  getOwnTutor,
  getTutor,
  saveTutor,
} from '../services/tutorService.js';
import { maxInteger } from '../utils/queryInput.js';
import {
  parseHelpRequestInput,
  parseHelpRequestUpdate,
  parseInquiryAnswer,
  parseInquiryInput,
  parseTutorInput,
  parseTutoringQuery,
} from '../utils/tutoringInput.js';
type WithId = RequestHandler<{ id: string }>;

export const listTutors: RequestHandler = async (request, response) => {
  response.json(await findTutors(parseTutoringQuery(request.query)));
};
export const tutorDetail: WithId = async (request, response) => {
  const id = /^\d+$/.test(request.params.id) ? Number(request.params.id) : 0;
  response.json(await getTutor(id <= maxInteger ? id : 0));
};
export const ownTutor: RequestHandler = async (_request, response) => {
  response.json({ tutor: await getOwnTutor(response.locals.userId) });
};
export const putTutor: RequestHandler = async (request, response) => {
  const input = parseTutorInput(request.body);
  response.json({ tutor: await saveTutor(response.locals.userId, input) });
};
export const removeTutor: RequestHandler = async (_request, response) => {
  await deleteTutor(response.locals.userId);
  response.status(204).end();
};

export const listHelpRequests: RequestHandler = async (request, response) => {
  response.json(await findHelpRequests(parseTutoringQuery(request.query)));
};
export const helpRequestDetail: WithId = async (request, response) => {
  response.json(await getHelpRequest(request.params.id));
};
export const postHelpRequest: RequestHandler = async (request, response) => {
  const input = parseHelpRequestInput(request.body);
  const { userId } = response.locals;
  response.status(201).json(await createHelpRequest(userId, input));
};
export const patchHelpRequest: WithId = async (request, response) => {
  const input = parseHelpRequestUpdate(request.body);
  const { userId } = response.locals;
  response.json(await updateHelpRequest(request.params.id, userId, input));
};
export const removeHelpRequest: WithId = async (request, response) => {
  await deleteHelpRequest(request.params.id, response.locals.userId);
  response.status(204).end();
};

export const listInquiries: RequestHandler = async (_request, response) => {
  response.json(await getInquiries(response.locals.userId));
};
export const postInquiry: RequestHandler = async (request, response) => {
  const input = parseInquiryInput(request.body);
  const { userId } = response.locals;
  response.status(201).json(await createInquiry(userId, input));
};
export const patchInquiry: WithId = async (request, response) => {
  const status = parseInquiryAnswer(request.body);
  const { userId } = response.locals;
  response.json(await answerInquiry(request.params.id, userId, status));
};
export const removeInquiry: WithId = async (request, response) => {
  await cancelInquiry(request.params.id, response.locals.userId);
  response.status(204).end();
};
