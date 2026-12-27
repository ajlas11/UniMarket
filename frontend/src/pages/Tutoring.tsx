import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router-dom';
import { Pagination } from '../components/marketplace/Pagination';
import {
  DateText,
  HelpRequestCard,
  InquiryForm,
  Loading,
  ModeSelect,
  Rate,
  TutorCard,
  TutoringTabs,
  cardGrid,
} from '../components/tutoring';
import { Badge, Button, EmptyState, Input, LoadError } from '../components/ui';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import {
  loadHelpRequest,
  loadHelpRequests,
  loadTutor,
  loadTutors,
  tutoringQuery,
  type Page,
} from '../services/tutoring';

function Browse<T>({
  kind,
  load,
  empty,
  action,
  card,
}: {
  kind: 'tutors' | 'help';
  load: (query: string, signal: AbortSignal) => Promise<Page<T>>;
  empty: string;
  action: ReactNode;
  card: (item: T) => ReactNode;
}) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const query = tutoringQuery(params);
  const { data, loading, error, retry } = useRemote(load, query);
  const current = new URLSearchParams(query);
  return (
    <div className="pt-7 text-forest">
      <TutoringTabs />
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">{t('tutoring.' + kind)}</h1>
          <p className="mt-3 text-muted">{t(`tutoring.${kind}Subtitle`)}</p>
        </div>
        {action}
      </div>
      <form
        key={query}
        role="search"
        className="my-7 grid items-end gap-4 rounded-2xl border border-line bg-white p-4 text-sm font-semibold sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          const next = new URLSearchParams();
          for (const [key, value] of new FormData(event.currentTarget))
            if (String(value).trim()) next.set(key, String(value).trim());
          setParams(tutoringQuery(next));
        }}
      >
        <label className="grid gap-1">
          {t('tutoring.searchLabel')}
          <Input
            name="q"
            defaultValue={current.get('q') ?? ''}
            placeholder={t('tutoring.searchHint')}
          />
        </label>
        <label className="grid gap-1">
          {t('tutoring.mode')}
          <ModeSelect any value={current.get('mode') ?? ''} />
        </label>
        {kind === 'tutors' ? (
          <label className="grid gap-1">
            {t('tutoring.maxRate')}
            <Input
              name="maxRate"
              inputMode="decimal"
              defaultValue={current.get('maxRate') ?? ''}
            />
          </label>
        ) : (
          <span className="hidden lg:block" />
        )}
        <Button type="submit">{t('search')}</Button>
      </form>
      {loading && <Loading />}
      {error && <LoadError message="failure" retry={retry} />}
      {data && !data.items.length && (
        <EmptyState>
          <h2 className="text-2xl">{t(empty)}</h2>
          {query && <Button onClick={() => setParams({})}>{t('clear')}</Button>}
        </EmptyState>
      )}
      {data && (
        <>
          <div className={cardGrid}>{data.items.map(card)}</div>
          <Pagination
            current={data.page}
            pages={data.pages}
            go={(page) => {
              current.set('page', String(page));
              setParams(current);
            }}
          />
        </>
      )}
    </div>
  );
}
export function Tutors() {
  const { t } = useTranslation();
  return (
    <Browse
      kind="tutors"
      load={loadTutors}
      empty="tutoring.noTutors"
      action={<Button to="/tutorji/moj-profil">{t('tutoring.own')}</Button>}
      card={(tutor) => <TutorCard key={tutor.id} tutor={tutor} />}
    />
  );
}
export function HelpRequests() {
  const { t } = useTranslation();
  return (
    <Browse
      kind="help"
      load={loadHelpRequests}
      empty="tutoring.noHelp"
      action={
        <Button to="/iscem-pomoc/objavi">{t('tutoring.postHelp')}</Button>
      }
      card={(request) => <HelpRequestCard key={request.id} request={request} />}
    />
  );
}
function Missing({ to }: { to: string }) {
  const { t } = useTranslation();
  return (
    <EmptyState>
      <h1 className="text-3xl">{t('tutoring.missing')}</h1>
      <Button to={to}>{t('tutoring.back')}</Button>
    </EmptyState>
  );
}
const layout =
  'mt-6 grid items-start gap-8 wrap-anywhere lg:grid-cols-[1.4fr_1fr]';
export function TutorDetails() {
  const { t } = useTranslation();
  const user = useUser();
  const { id = '' } = useParams();
  const { data, loading, error, retry } = useRemote(loadTutor, id);
  if (loading) return <Loading />;
  if (error) return <LoadError message="failure" retry={retry} />;
  if (!data) return <Missing to="/tutorji" />;
  return (
    <div className="pt-7 text-forest">
      <TutoringTabs />
      <article className={layout}>
        <div>
          <h1 className="text-4xl">{data.name}</h1>
          <p className="mt-2 text-muted">
            {data.faculty}
            {data.studyYear &&
              ' · ' + t('tutoring.yearValue', { year: data.studyYear })}
          </p>
          <p className="mt-4 text-3xl font-bold">
            <Rate value={data.hourlyRate} />
          </p>
          <p className="mt-2 text-sm text-muted">
            {t('tutoring.' + data.mode)}
            {data.languages && ' · ' + data.languages}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {data.subjects.map((subject) => (
              <Badge key={subject}>{subject}</Badge>
            ))}
          </div>
          <p className="mt-6 whitespace-pre-line border-t border-line pt-5 text-ink">
            {data.bio}
          </p>
        </div>
        {user?.id === data.id ? (
          <Button to="/tutorji/moj-profil">{t('edit')}</Button>
        ) : (
          <InquiryForm
            key={data.id}
            title={t('tutoring.contact')}
            target={{ tutorId: data.id, subjects: data.subjects }}
          />
        )}
      </article>
    </div>
  );
}
export function HelpRequestDetails() {
  const { t } = useTranslation();
  const user = useUser();
  const { id } = useParams();
  const { data, loading, error, retry } = useRemote(loadHelpRequest, id);
  if (loading) return <Loading />;
  if (error) return <LoadError message="failure" retry={retry} />;
  if (!data) return <Missing to="/iscem-pomoc" />;
  return (
    <div className="pt-7 text-forest">
      <TutoringTabs />
      <article className={layout}>
        <div>
          {!data.open && <Badge>{t('tutoring.closed')}</Badge>}
          <h1 className="mt-2 text-4xl">{data.subject}</h1>
          <p className="mt-2 text-sm text-muted">
            {data.author.name} · <DateText value={data.createdAt} />
          </p>
          <p className="mt-4 text-2xl font-bold">
            {data.budget === null ? (
              t('tutoring.byAgreement')
            ) : (
              <Rate value={data.budget} />
            )}
          </p>
          <p className="mt-2 text-sm text-muted">
            {t('tutoring.' + data.mode)}
          </p>
          <p className="mt-6 whitespace-pre-line border-t border-line pt-5 text-ink">
            {data.description}
          </p>
        </div>
        {user?.id === data.author.id ? (
          <Button to={'/iscem-pomoc/' + data.id + '/uredi'}>{t('edit')}</Button>
        ) : (
          data.open && (
            <InquiryForm
              key={data.id}
              title={t('tutoring.offer')}
              target={{ helpRequestId: data.id }}
            />
          )
        )}
      </article>
    </div>
  );
}
