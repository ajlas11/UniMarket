import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useUser } from '../hooks/useUser';
import { ApiError } from '../services/api';
import { euros } from '../services/price';
import {
  modes,
  sendInquiry,
  type HelpRequest,
  type InquiryInput,
  type Mode,
  type Tutor,
} from '../services/tutoring';
import { Badge, Button, Card, Input, LoadingSpinner } from './ui';

export const cardGrid =
  'grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6';
export function Loading() {
  return (
    <div className="grid place-items-center py-16">
      <LoadingSpinner />
    </div>
  );
}
export function Rate({ value }: { value: number }) {
  const { t, i18n } = useTranslation();
  return value === 0
    ? t('tutoring.free')
    : t('tutoring.perHour', { price: euros(i18n.language).format(value) });
}
export function TutoringTabs() {
  const { t } = useTranslation();
  const user = useUser();
  const tabs = [
    ['/tutorji', 'tutoring.tutors'],
    ['/iscem-pomoc', 'tutoring.help'],
    ...(user ? [['/povprasevanja', 'tutoring.inquiries']] : []),
  ];
  return (
    <nav aria-label={t('tutoring.section')} className="flex flex-wrap gap-2">
      {tabs.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end
          className="flex min-h-11 items-center rounded-xl px-4 font-semibold hover:bg-sage aria-[current=page]:bg-sage"
        >
          {t(label)}
        </NavLink>
      ))}
    </nav>
  );
}
export function TutorCard({ tutor }: { tutor: Tutor }) {
  const { t } = useTranslation();
  return (
    <Card>
      <Link
        to={'/tutorji/' + tutor.id}
        className="flex h-full flex-col gap-3 rounded-2xl p-5 wrap-anywhere"
      >
        <div>
          <h3 className="text-lg">{tutor.name}</h3>
          <p className="text-sm text-muted">
            {tutor.faculty}
            {tutor.studyYear &&
              ' · ' + t('tutoring.yearValue', { year: tutor.studyYear })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tutor.subjects.slice(0, 4).map((subject) => (
            <Badge key={subject}>{subject}</Badge>
          ))}
          {tutor.subjects.length > 4 && (
            <Badge>+{tutor.subjects.length - 4}</Badge>
          )}
        </div>
        <p className="line-clamp-3 text-sm">{tutor.bio}</p>
        <p className="mt-auto flex flex-wrap justify-between gap-2 text-forest">
          <strong>
            <Rate value={tutor.hourlyRate} />
          </strong>
          <span className="text-sm">{t('tutoring.' + tutor.mode)}</span>
        </p>
      </Link>
    </Card>
  );
}
export function HelpRequestCard({ request }: { request: HelpRequest }) {
  const { t } = useTranslation();
  return (
    <Card>
      <Link
        to={'/iscem-pomoc/' + request.id}
        className="flex h-full flex-col gap-3 rounded-2xl p-5 wrap-anywhere"
      >
        {!request.open && (
          <span>
            <Badge>{t('tutoring.closed')}</Badge>
          </span>
        )}
        <div>
          <h3 className="text-lg">{request.subject}</h3>
          <p className="text-sm text-muted">{request.author.name}</p>
        </div>
        <p className="line-clamp-3 text-sm">{request.description}</p>
        <p className="mt-auto flex flex-wrap justify-between gap-2 text-forest">
          <strong>
            {request.budget === null ? (
              t('tutoring.byAgreement')
            ) : (
              <Rate value={request.budget} />
            )}
          </strong>
          <span className="text-sm">{t('tutoring.' + request.mode)}</span>
        </p>
      </Link>
    </Card>
  );
}
export function ModeSelect({
  value,
  any = false,
}: {
  value?: Mode | string;
  any?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <select
      name="mode"
      defaultValue={value}
      className="min-h-12 min-w-0 rounded-xl border border-line bg-white px-3"
    >
      {any && <option value="">{t('tutoring.anyMode')}</option>}
      {modes
        .filter((mode) => !any || mode !== 'both')
        .map((mode) => (
          <option key={mode} value={mode}>
            {t('tutoring.' + mode)}
          </option>
        ))}
    </select>
  );
}
export function DateText({ value }: { value: string }) {
  const { i18n } = useTranslation();
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeZone: 'Europe/Ljubljana',
      }).format(new Date(value))}
    </time>
  );
}
type Target =
  { tutorId: number; subjects: string[] } | { helpRequestId: string };
/** Sends one message. Contact details are shared only after acceptance. */
export function InquiryForm({
  target,
  title,
}: {
  target: Target;
  title: ReactNode;
}) {
  const { t } = useTranslation();
  const user = useUser();
  const { pathname } = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(data: FormData) {
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const message = read('message');
    const subject = read('subject');
    if (!message || ('tutorId' in target && !subject))
      return setError('requiredFields');
    const input: InquiryInput =
      'tutorId' in target
        ? { tutorId: target.tutorId, subject, message }
        : { helpRequestId: target.helpRequestId, message };
    setBusy(true);
    setError('');
    try {
      await sendInquiry(input);
      setSent(true);
    } catch (reason) {
      const status = reason instanceof ApiError ? reason.status : 0;
      setError(
        {
          404: 'tutoring.missing',
          409: 'tutoring.waiting',
          429: 'tutoring.limit',
        }[status] ?? 'failure',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-xl">{title}</h2>
      {sent ? (
        <div role="status" className="grid gap-4">
          <p className="font-semibold text-success">{t('tutoring.sentOk')}</p>
          <Button to="/povprasevanja">{t('tutoring.inquiries')}</Button>
        </div>
      ) : !user ? (
        <>
          <p>{t('tutoring.signIn')}</p>
          <Link
            to="/prijava"
            state={{ from: pathname }}
            className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
          >
            {t('signIn')}
          </Link>
        </>
      ) : (
        <form
          noValidate
          className="grid gap-4 text-sm font-semibold"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget));
          }}
        >
          {'tutorId' in target && (
            <label className="grid gap-1">
              {t('tutoring.subject')}
              <Input
                name="subject"
                maxLength={80}
                list="tutor-subjects"
                defaultValue={
                  target.subjects.length === 1 ? target.subjects[0] : ''
                }
              />
              <datalist id="tutor-subjects">
                {target.subjects.map((subject) => (
                  <option key={subject} value={subject} />
                ))}
              </datalist>
            </label>
          )}
          <label className="grid gap-1">
            {t('tutoring.message')}
            <textarea
              name="message"
              rows={4}
              maxLength={1000}
              className="rounded-xl border border-line p-3 font-normal"
            />
          </label>
          <p className="font-normal text-muted">{t('tutoring.consent')}</p>
          {error && (
            <p role="alert" className="text-error">
              {t(error)}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {t(busy ? 'loading' : 'tutoring.send')}
          </Button>
        </form>
      )}
    </section>
  );
}
export function ConfirmButton({
  label,
  question,
  disabled,
  action,
}: {
  label: string;
  question: string;
  disabled: boolean;
  action: () => void;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button
        type="button"
        className="min-h-11 text-error underline"
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  return (
    <div role="group" aria-label={question} className="grid gap-3">
      <p>{question}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setAsking(false)}>{t('cancel')}</Button>
        <Button variant="accent" disabled={disabled} onClick={action}>
          {label}
        </Button>
      </div>
    </div>
  );
}
