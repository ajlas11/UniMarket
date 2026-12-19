import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import sl from './locales/sl.json' with { type: 'json' };
import en from './locales/en.json' with { type: 'json' };
import bs from './locales/bs.json' with { type: 'json' };
import mk from './locales/mk.json' with { type: 'json' };

export const languages = {
  sl: 'Slovenščina',
  en: 'English',
  bs: 'Bosanski / Hrvatski / Srpski',
  mk: 'Македонски',
};
export const storageKey = 'unimarket.language';
export function initialLanguage() {
  try {
    const saved = globalThis.localStorage?.getItem(storageKey);
    if (saved && Object.hasOwn(languages, saved)) return saved;
  } catch {
    /* Storage may be blocked by browser privacy settings. */
  }
  return 'sl';
}
i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
  try {
    globalThis.localStorage?.setItem(storageKey, language);
  } catch {
    /* Keep the selection for this session. */
  }
});
void i18n.use(initReactI18next).init({
  resources: {
    sl: { translation: sl },
    en: { translation: en },
    bs: { translation: bs },
    mk: { translation: mk },
  },
  lng: initialLanguage(),
  fallbackLng: 'sl',
  supportedLngs: Object.keys(languages),
  initAsync: false,
  interpolation: { escapeValue: false },
});
export default i18n;
