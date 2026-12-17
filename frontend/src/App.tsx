import { Route, Routes, useSearchParams } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { Home } from './pages/Home';
import { Marketplace } from './pages/Marketplace';
import { Welcome } from './pages/Welcome';
import { Badge, Button, EmptyState } from './components/ui';
import { ListingDetails } from './pages/ListingDetails';
const pages = {
  prijava: 'Prijava',
  priljubljeni: 'Priljubljeni',
  objavi: 'Objavi oglas',
  'o-nas': 'O nas',
  pomoc: 'Pomoč',
  pogoji: 'Pogoji uporabe',
  zasebnost: 'Zasebnost',
};
function Placeholder({ title }: { title: string }) {
  const [params] = useSearchParams();
  const query = params.get('q') || params.get('kategorija');
  return (
    <EmptyState>
      <Badge>V pripravi</Badge>
      <h1 className="text-3xl">{title}</h1>
      {query && <p className="max-w-full break-all">Izbrano: {query}</p>}
      <Button to="/">Nazaj na začetno stran</Button>
    </EmptyState>
  );
}
export function App() {
  return (
    <Routes>
      <Route path="/status" element={<Welcome />} />
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="oglasi/:id" element={<ListingDetails />} />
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
              <h1>Strani ni mogoče najti.</h1>
              <Button to="/">Na začetno stran</Button>
            </EmptyState>
          }
        />
      </Route>
    </Routes>
  );
}
