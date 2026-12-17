import { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Heart, Menu, X, Plus } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button, Container, IconButton } from '../components/ui';
function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="border-b border-line bg-surface">
      <Container>
        <nav
          aria-label="Glavna navigacija"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              toggle.current?.focus();
            }
          }}
          className="flex min-h-20 flex-wrap items-center justify-between gap-3 py-3 text-sm font-semibold text-forest"
        >
          <Link to="/" className="flex">
            <Logo />
          </Link>
          <div className="md:hidden">
            <IconButton
              ref={toggle}
              aria-label={open ? 'Zapri meni' : 'Odpri meni'}
              aria-expanded={open}
              aria-controls="navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </IconButton>
          </div>
          <div
            id="navigation"
            className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-2 md:flex md:w-auto md:flex-1 md:flex-row md:items-center md:gap-6 lg:gap-9`}
          >
            <Link
              className="flex min-h-11 items-center hover:underline md:mr-auto lg:ml-8"
              to="/oglasi"
            >
              Razišči oglase
            </Link>
            <Link
              to="/priljubljeni"
              aria-label="Priljubljeni"
              className="flex min-h-11 min-w-11 items-center gap-2 hover:underline md:justify-center md:hover:bg-sage md:rounded-full"
            >
              <Heart size={22} />
              <span className="md:hidden">Priljubljeni</span>
            </Link>
            <Link
              className="flex min-h-11 items-center hover:underline"
              to="/prijava"
            >
              Prijava
            </Link>
            <Button to="/objavi">
              <Plus size={19} />
              Objavi oglas
            </Button>
          </div>
        </nav>
      </Container>
    </header>
  );
}
function Footer() {
  return (
    <footer className="mt-16 bg-forest py-10 text-cream">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <Link to="/">
              <Logo tone="light" />
            </Link>
            <p className="mt-2 text-sm">
              Študentska tržnica za nakup in prodajo rabljenih stvari.
            </p>
          </div>
          <nav
            aria-label="Noga"
            className="flex flex-wrap gap-x-6 text-sm font-medium [&_a]:py-3 [&_a:hover]:underline"
          >
            <Link to="/o-nas">O nas</Link>
            <Link to="/pomoc">Pomoč</Link>
            <Link to="/pogoji">Pogoji uporabe</Link>
            <Link to="/zasebnost">Zasebnost</Link>
          </nav>
        </div>
        <p className="mt-8 border-t border-white/20 pt-6 text-xs">
          © {new Date().getFullYear()} UniMarket · Študentski projekt pri
          predmetu TPO na UL FRI
        </p>
      </Container>
    </footer>
  );
}
export function MainLayout() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.key]);
  return (
    <>
      <Navbar key={location.key} />
      <main>
        <Container>
          <Outlet />
        </Container>
      </main>
      <Footer />
    </>
  );
}
