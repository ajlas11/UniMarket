import { Globe, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languages } from '../i18n';
export function LanguageSelector() {
  const { t, i18n } = useTranslation();
  return (
    <label className="relative flex h-11 items-center gap-1 rounded-xl px-2 text-sm text-forest hover:bg-sage focus-within:ring-2">
      <Globe aria-hidden size={17} />
      <span aria-hidden>
        {i18n.language === 'bs' ? 'B/H/S' : i18n.language.toUpperCase()}
      </span>
      <ChevronDown size={14} aria-hidden />
      <select
        aria-label={t('language')}
        value={i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="absolute inset-0 w-full cursor-pointer opacity-0"
      >
        {Object.entries(languages).map(([code, label]) => (
          <option lang={code} key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
