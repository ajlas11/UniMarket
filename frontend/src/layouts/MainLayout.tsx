import { useShopping } from '../hooks/useShopping';
import { ShoppingCart } from 'lucide-react';
import { useUser } from '../hooks/useUser';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '../components/LanguageSelector';
import { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Heart, Menu, X, Plus } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button, Container, IconButton } from '../components/ui';
function Navbar() {
  const { t } = useTranslation();
  const user = useUser();
  const { cart } = useShopping();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="border-b border-line bg-surface">
      <Container>
        <nav
          aria-label={t('nav')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              toggle.current?.focus();
            }
          }}
          className="flex min-h-20 flex-wrap items-center justify-between gap-1 sm:gap-3 py-3 text-sm font-semibold text-forest"
        >
          <Link to="/" className="flex">
            <span className="hidden min-[440px]:block">
              <Logo />
            </span>
            <span className="min-[440px]:hidden">
              <Logo variant="icon" />
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-1 lg:order-last">
            <Link
              to="/kosarica"
              aria-label={t('cart') + ' (' + cart.length + ')'}
              className="relative grid size-11 place-items-center rounded-full hover:bg-sage"
            >
              <ShoppingCart size={21} />
              <span className="absolute right-0 top-0 rounded-full bg-apricot px-1.5 text-xs font-bold text-pine">
                {cart.length}
              </span>
            </Link>
            <LanguageSelector />
            <div className="lg:hidden">
              <IconButton
                ref={toggle}
                aria-label={open ? t('closeMenu') : t('openMenu')}
                aria-expanded={open}
                aria-controls="navigation"
                onClick={() => setOpen(!open)}
              >
                {open ? <X /> : <Menu />}
              </IconButton>
            </div>
          </div>
          <div
            id="navigation"
            className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-2 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:gap-6 xl:gap-9`}
          >
            <Link
              className="flex min-h-11 items-center hover:underline xl:ml-8"
              to="/oglasi"
            >
              {t('browse')}
            </Link>
            <Link
              className="flex min-h-11 items-center hover:underline lg:mr-auto"
              to="/tutorji"
            >
              {t('tutoring.tutors')}
            </Link>
            <Link
              to="/priljubljeni"
              aria-label={t('favorites')}
              className="flex min-h-11 min-w-11 items-center gap-2 hover:underline lg:justify-center lg:hover:bg-sage lg:rounded-full"
            >
              <Heart size={22} />
              <span className="lg:hidden">{t('favorites')}</span>
            </Link>
            <Link
              className="flex min-h-11 items-center hover:underline"
              to={user ? '/profil' : '/prijava'}
            >
              {t(user ? 'profile' : 'login')}
            </Link>
            <Button to="/objavi">
              <Plus size={19} />
              {t('post')}
            </Button>
          </div>
        </nav>
      </Container>
    </header>
  );
}
function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="mt-16 bg-forest py-10 text-cream">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <Link to="/">
              <Logo tone="light" />
            </Link>
            <p className="mt-2 text-sm">{t('tagline')}</p>
          </div>
          <nav
            aria-label={t('footer')}
            className="flex flex-wrap gap-x-6 text-sm font-medium [&_a]:py-3 [&_a:hover]:underline"
          >
            <Link to="/o-nas">{t('about')}</Link>
            <Link to="/pomoc">{t('help')}</Link>
            <Link to="/pogoji">{t('terms')}</Link>
            <Link to="/zasebnost">{t('privacy')}</Link>
          </nav>
        </div>
        <p className="mt-8 border-t border-white/20 pt-6 text-xs">
          © {new Date().getFullYear()} UniMarket · {t('credit')}
        </p>
      </Container>
    </footer>
  );
}
export function MainLayout() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash === '#history')
      document.getElementById('history')?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.key, location.hash]);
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
