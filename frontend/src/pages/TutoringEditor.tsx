import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmButton, Loading, ModeSelect } from '../components/tutoring';
import { Button, EmptyState, Input, LoadError } from '../components/ui';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import {
  deleteHelpRequest,
  deleteTutor,
  loadHelpRequest,
  loadOwnTutor,
  parseRate,
  parseSubjects,
  saveHelpRequest,
  saveTutor,
  setHelpRequestOpen,
  type HelpRequest,
  type Mode,
  type Tutor,
} from '../services/tutoring';

function useSave() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<string>) {
    setBusy(true);
    setError('');
    try {
      navigate(await action(), { state: { saved: true } });
    } catch {
      setError('failure');
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
const reader = (form: HTMLFormElement) => {
  const data = new FormData(form);
  return (key: string) => String(data.get(key) ?? '').trim();
};
function useRateText() {
  const { i18n } = useTranslation();
  return (value?: number | null) =>
    value == null
      ? ''
      : new Intl.NumberFormat(i18n.language, { useGrouping: false }).format(
          value,
        );
}

export function TutorEditor() {
  const user = useUser()!;
  const { data, loading, error, retry } = useRemote(
    loadOwnTutor,
    String(user.id),
  );
  if (loading) return <Loading />;
  if (error) return <LoadError message="failure" retry={retry} />;
  return <TutorForm tutor={data ?? undefined} />;
}
function TutorForm({ tutor }: { tutor?: Tutor }) {
  const { t } = useTranslation();
  const rateText = useRateText();
  const { busy, error, setError, run } = useSave();
  return (
    <section className="panel max-w-2xl">
      <h1>{t(tutor ? 'tutoring.own' : 'tutoring.become')}</h1>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const read = reader(event.currentTarget);
          const [bio, faculty, languages, year] = [
            'bio',
            'faculty',
            'languages',
            'studyYear',
          ].map(read);
          const subjects = parseSubjects(read('subjects'));
          const hourlyRate = parseRate(read('hourlyRate'));
          if (!bio || !faculty || !subjects.length || !read('hourlyRate'))
            return setError('requiredFields');
          if (subjects.length > 10 || subjects.some((name) => name.length > 80))
            return setError('tutoring.badSubjects');
          if (hourlyRate === undefined) return setError('tutoring.badRate');
          const active = read('active') === 'on';
          void run(async () => {
            const saved = await saveTutor({
              bio,
              faculty,
              languages,
              subjects,
              hourlyRate,
              active,
              studyYear: year ? Number(year) : null,
              mode: read('mode') as Mode,
            });
            return active ? '/tutorji/' + saved.tutor.id : '/tutorji';
          });
        }}
      >
        <label>
          {t('tutoring.subjects')}
          <Input
            name="subjects"
            placeholder={t('tutoring.subjectsHint')}
            defaultValue={tutor?.subjects.join(', ')}
          />
        </label>
        <label>
          {t('tutoring.bio')}
          <textarea
            className="rounded-xl border border-line p-3"
            rows={5}
            name="bio"
            maxLength={2000}
            defaultValue={tutor?.bio}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            {t('tutoring.faculty')}
            <Input
              name="faculty"
              maxLength={120}
              defaultValue={tutor?.faculty}
            />
          </label>
          <label>
            {t('tutoring.year')}
            <select
              name="studyYear"
              defaultValue={tutor?.studyYear ?? ''}
              className="min-h-12 rounded-xl border border-line px-3"
            >
              <option value="">—</option>
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('tutoring.rate')}
            <Input
              name="hourlyRate"
              inputMode="decimal"
              maxLength={7}
              defaultValue={rateText(tutor?.hourlyRate)}
            />
          </label>
          <label>
            {t('tutoring.mode')}
            <ModeSelect value={tutor?.mode ?? 'both'} />
          </label>
        </div>
        <label>
          {t('tutoring.languages')}
          <Input
            name="languages"
            maxLength={120}
            defaultValue={tutor?.languages}
          />
        </label>
        <label className="min-h-11 grid-cols-[auto_1fr] items-center">
          <input
            className="size-5 accent-forest"
            type="checkbox"
            name="active"
            defaultChecked={tutor?.active ?? true}
          />
          {t('tutoring.visible')}
        </label>
        {error && <p role="alert">{t(error)}</p>}
        <Button type="submit" disabled={busy}>
          {t(busy ? 'loading' : 'save')}
        </Button>
      </form>
      {tutor && (
        <ConfirmButton
          label={t('tutoring.deleteProfile')}
          question={t('tutoring.confirmDelete')}
          disabled={busy}
          action={() =>
            void run(async () => {
              await deleteTutor();
              return '/tutorji';
            })
          }
        />
      )}
    </section>
  );
}

export function HelpRequestEditor() {
  const { t } = useTranslation();
  const user = useUser()!;
  const { id } = useParams();
  const { data, loading, error, retry } = useRemote(loadHelpRequest, id);
  if (loading) return <Loading />;
  if (error) return <LoadError message="failure" retry={retry} />;
  if (id && data?.author.id !== user.id)
    return <EmptyState>{t('tutoring.missing')}</EmptyState>;
  return <HelpRequestForm key={id ?? 'new'} request={data ?? undefined} />;
}
function HelpRequestForm({ request }: { request?: HelpRequest }) {
  const { t } = useTranslation();
  const rateText = useRateText();
  const { busy, error, setError, run } = useSave();
  return (
    <section className="panel max-w-2xl">
      <h1>{t(request ? 'edit' : 'tutoring.postHelp')}</h1>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const read = reader(event.currentTarget);
          const subject = read('subject');
          const description = read('description');
          const budgetText = read('budget');
          const budget = budgetText ? parseRate(budgetText) : null;
          if (!subject || !description) return setError('requiredFields');
          if (budget === undefined) return setError('tutoring.badRate');
          void run(async () => {
            const saved = await saveHelpRequest(request?.id, {
              subject,
              description,
              budget,
              mode: read('mode') as Mode,
            });
            return '/iscem-pomoc/' + saved.id;
          });
        }}
      >
        <label>
          {t('tutoring.subject')}
          <Input
            name="subject"
            maxLength={80}
            defaultValue={request?.subject}
          />
        </label>
        <label>
          {t('tutoring.helpDescription')}
          <textarea
            className="rounded-xl border border-line p-3"
            rows={5}
            name="description"
            maxLength={2000}
            defaultValue={request?.description}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            {t('tutoring.mode')}
            <ModeSelect value={request?.mode ?? 'both'} />
          </label>
          <label>
            {t('tutoring.budget')}
            <Input
              name="budget"
              inputMode="decimal"
              maxLength={7}
              defaultValue={rateText(request?.budget)}
            />
          </label>
        </div>
        {error && <p role="alert">{t(error)}</p>}
        <Button type="submit" disabled={busy}>
          {t(busy ? 'loading' : request ? 'save' : 'tutoring.publish')}
        </Button>
      </form>
      {request && (
        <>
          <Button
            variant="accent"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await setHelpRequestOpen(request.id, !request.open);
                return '/iscem-pomoc/' + request.id;
              })
            }
          >
            {t(request.open ? 'tutoring.close' : 'tutoring.reopen')}
          </Button>
          <ConfirmButton
            label={t('delete')}
            question={t('tutoring.confirmDelete')}
            disabled={busy}
            action={() =>
              void run(async () => {
                await deleteHelpRequest(request.id);
                return '/iscem-pomoc';
              })
            }
          />
        </>
      )}
    </section>
  );
}
