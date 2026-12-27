import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { IconButton } from './ui';
import { useUser } from '../hooks/useUser';
import { session } from '../services/session';
export function Favorite({ id }: { id: string }) {
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const active = user?.favorites.includes(id) ?? false;
  return (
    <IconButton
      aria-pressed={active}
      aria-label={t(
        !user ? 'favoriteLogin' : active ? 'removeFavorite' : 'addFavorite',
      )}
      onClick={() =>
        user
          ? session.toggle(id)
          : navigate('/prijava', {
              state: { from: location.pathname + location.search },
            })
      }
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
    </IconButton>
  );
}
