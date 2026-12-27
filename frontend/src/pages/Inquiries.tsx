import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  DateText,
  HelpRequestCard,
  Loading,
  TutoringTabs,
  cardGrid,
} from '../components/tutoring';
import { Badge, Button, LoadError } from '../components/ui';
import { useRemote } from '../hooks/useRemote';
import { useUser } from '../hooks/useUser';
import {
  answerInquiry,
  cancelInquiry,
  loadHelpRequests,
  loadInquiries,
  type Inquiry,
} from '../services/tutoring';

function InquiryItem({
  item,
  incoming,
  changed,
}: {
  item: Inquiry;
  incoming: boolean;
  changed: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      changed();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  const { contact } = item.person;
  return (
    <article className="grid gap-3 rounded-2xl border border-line bg-white p-5 wrap-anywhere">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg">
            {item.helpRequestId ? (
              <Link
                className="hover:underline"
                to={'/iscem-pomoc/' + item.helpRequestId}
              >
                {item.subject}
              </Link>
            ) : (
              item.subject
            )}
          </h3>
          <p className="text-sm text-muted">
            {t(incoming ? 'tutoring.from' : 'tutoring.to')} {item.person.name} ·{' '}
            <DateText value={item.createdAt} />
          </p>
        </div>
        <Badge>{t('tutoring.' + item.status)}</Badge>
      </div>
      <p className="whitespace-pre-line text-ink">{item.message}</p>
      {contact && (
        <p className="rounded-xl bg-cream p-4 text-sm">
          <a className="font-bold underline" href={'mailto:' + contact.email}>
            {contact.email}
          </a>
          {contact.phone && (
            <>
              {' · '}
              <a
                className="font-bold underline"
                href={'tel:' + contact.phone.replace(/[^\d+]/g, '')}
              >
                {contact.phone}
              </a>
            </>
          )}
        </p>
      )}
      {item.status === 'pending' &&
        (incoming ? (
          <>
            <p className="text-sm text-muted">{t('tutoring.acceptHint')}</p>
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={busy}
                onClick={() =>
                  void run(() => answerInquiry(item.id, 'accepted'))
                }
              >
                {t('tutoring.accept')}
              </Button>
              <Button
                variant="accent"
                disabled={busy}
                onClick={() =>
                  void run(() => answerInquiry(item.id, 'declined'))
                }
              >
                {t('tutoring.decline')}
              </Button>
            </div>
          </>
        ) : (
          <div>
            <button
              type="button"
              className="min-h-11 text-sm underline"
              disabled={busy}
              onClick={() => void run(() => cancelInquiry(item.id))}
            >
              {t('tutoring.withdraw')}
            </button>
          </div>
        ))}
      {failed && (
        <p role="alert" className="text-error">
          {t('failure')}
        </p>
      )}
    </article>
  );
}
export function Inquiries() {
  const { t } = useTranslation();
  const user = useUser()!;
  const { data, loading, error, retry } = useRemote(
    loadInquiries,
    String(user.id),
  );
  const own = useRemote(loadHelpRequests, 'author=' + user.id);
  return (
    <div className="pt-7 text-forest">
      <TutoringTabs />
      <h1 className="mt-5 text-4xl sm:text-5xl">{t('tutoring.inquiries')}</h1>
      {loading && <Loading />}
      {error && <LoadError message="failure" retry={retry} />}
      {data && (
        <div className="mt-7 grid items-start gap-8 lg:grid-cols-2">
          {(['received', 'sent'] as const).map((kind) => (
            <section key={kind} className="grid min-w-0 gap-4">
              <h2 className="text-2xl">{t('tutoring.' + kind)}</h2>
              {!data[kind].length && <p>{t('tutoring.noInquiries')}</p>}
              {data[kind].map((item) => (
                <InquiryItem
                  key={item.id}
                  item={item}
                  incoming={kind === 'received'}
                  changed={retry}
                />
              ))}
            </section>
          ))}
        </div>
      )}
      {!!own.data?.items.length && (
        <section className="mt-12">
          <h2 className="mb-5 text-2xl">{t('tutoring.ownRequests')}</h2>
          <div className={cardGrid}>
            {own.data.items.map((request) => (
              <HelpRequestCard key={request.id} request={request} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
