import { ShoppingPage, Orders } from './pages/Shopping';
import { Profile, Favorites } from './pages/Profile';
import { Editor } from './pages/Editor';
import { Inquiries } from './pages/Inquiries';
import {
  HelpRequestDetails,
  HelpRequests,
  TutorDetails,
  Tutors,
} from './pages/Tutoring';
import { HelpRequestEditor, TutorEditor } from './pages/TutoringEditor';
import { Protected, Account } from './pages/Account';
import { useTranslation } from 'react-i18next';
import { Route, Routes, useSearchParams } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { Home } from './pages/Home';
import { Marketplace } from './pages/Marketplace';
import { Welcome } from './pages/Welcome';
import { Badge, Button, EmptyState } from './components/ui';
import { ListingDetails } from './pages/ListingDetails';
const pages = {
  'o-nas': 'about',
  pomoc: 'help',
  pogoji: 'terms',
  zasebnost: 'privacy',
  pozabljeno: 'forgot',
};
function Placeholder({ title }: { title: string }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const query = params.get('q') || params.get('kategorija');
  return (
    <EmptyState>
      <Badge>{t('soon')}</Badge>
      <h1 className="text-3xl">{t(title)}</h1>
      {query && (
        <p className="max-w-full break-all">
          {t('selected')} {query}
        </p>
      )}
      <Button to="/">{t('backHome')}</Button>
    </EmptyState>
  );
}
export function App() {
  const { t } = useTranslation();
  return (
    <Routes>
      <Route path="/status" element={<Welcome />} />
      <Route element={<MainLayout />}>
        <Route path="prijava" element={<Account key="login" mode="login" />} />
        <Route
          path="registracija"
          element={<Account key="register" mode="register" />}
        />
        <Route path="kosarica" element={<ShoppingPage />} />
        <Route element={<Protected />}>
          <Route path="nakup/:id?" element={<ShoppingPage checkout />} />
          <Route path="narocilo/:id" element={<Orders confirmation />} />
          <Route path="profil" element={<Profile />} />
          <Route path="objavi" element={<Editor />} />
          <Route path="oglasi/:id/uredi" element={<Editor />} />
          <Route path="tutorji/moj-profil" element={<TutorEditor />} />
          <Route path="iscem-pomoc/objavi" element={<HelpRequestEditor />} />
          <Route path="iscem-pomoc/:id/uredi" element={<HelpRequestEditor />} />
          <Route path="povprasevanja" element={<Inquiries />} />
          <Route path="priljubljeni" element={<Favorites />} />
        </Route>
        <Route index element={<Home />} />
        <Route path="oglasi/:id" element={<ListingDetails />} />
        <Route path="tutorji" element={<Tutors />} />
        <Route path="tutorji/:id" element={<TutorDetails />} />
        <Route path="iscem-pomoc" element={<HelpRequests />} />
        <Route path="iscem-pomoc/:id" element={<HelpRequestDetails />} />
        <Route path="oglasi" element={<Marketplace />} />
        {Object.entries(pages).map(([path, title]) => (
          <Route
            key={path}
            path={path}
            element={<Placeholder title={title} />}
          />
        ))}
        <Route
          path="*"
          element={
            <EmptyState>
              <h1>{t('notFound')}</h1>
              <Button to="/">{t('goHome')}</Button>
            </EmptyState>
          }
        />
      </Route>
    </Routes>
  );
}
