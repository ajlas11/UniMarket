import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { IconButton } from './ui';
import { useUser } from '../hooks/useUser';
import { useFavorites } from '../hooks/useFavorites';
import { favorites } from '../services/favorites';
export function Favorite({ id }: { id: string }) {
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const active = useFavorites().includes(id);
  return (
    <IconButton
      aria-pressed={active}
      aria-label={t(
        !user ? 'favoriteLogin' : active ? 'removeFavorite' : 'addFavorite',
      )}
      onClick={() =>
        user
          ? void favorites.toggle(id)
          : navigate('/prijava', {
              state: { from: location.pathname + location.search },
            })
      }
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
    </IconButton>
  );
}
