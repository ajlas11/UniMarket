import test from 'node:test';
import assert from 'node:assert/strict';
import i18n, { languages, initialLanguage, storageKey } from '../src/i18n.ts';
import { resultCount, priceError } from '../src/services/marketplace.ts';
import { listings, categoryKey } from '../src/mocks/marketplace.ts';
test('Slovenian default and live switching preserve listing content', async () => {
  assert.equal(i18n.language, 'sl');
  const original = JSON.stringify(listings);
  const error = priceError({ min: '-1', max: '' });
  for (const [language, search, category, count] of [
    ['en', 'Search', 'Electronics', '2 listings'],
    ['bs', 'Traži', 'Elektronika', '2 oglasa'],
    ['mk', 'Барај', 'Електроника', '2 огласи'],
    ['sl', 'Poišči', 'Elektronika', '2 oglasa'],
  ]) {
    await i18n.changeLanguage(language);
    assert.equal(i18n.t('search'), search);
    assert.equal(i18n.t(categoryKey(listings[0].category)), category);
    assert.equal(resultCount(2), count);
    assert.ok(i18n.exists(error, { fallbackLng: false }));
    assert.equal(JSON.stringify(listings), original);
  }
});
test('selected language persists and invalid or blocked storage defaults to Slovenian', async (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key),
      setItem: (key, value) => values.set(key, value),
    },
  });
  await i18n.changeLanguage('mk');
  assert.equal(values.get(storageKey), 'mk');
  assert.equal(initialLanguage(), 'mk');
  values.set(storageKey, 'unknown');
  assert.equal(initialLanguage(), 'sl');
  Object.defineProperty(globalThis, 'localStorage', {
    get() {
      throw new Error('blocked');
    },
  });
  await i18n.changeLanguage('en');
  assert.equal(i18n.t('home'), 'Home');
  assert.equal(initialLanguage(), 'sl');
  await i18n.changeLanguage('sl');
});
test('each language supplies its own interface keys and plural forms', () => {
  for (const language of Object.keys(languages)) {
    const bundle = i18n.getResourceBundle(language, 'translation');
    const source = i18n.getResourceBundle('sl', 'translation');
    for (const key of Object.keys(source).filter(
      (key) => !key.startsWith('count_'),
    )) {
      assert.ok(bundle[key], language + ' ' + key);
      if (typeof source[key] === 'object')
        assert.deepEqual(Object.keys(bundle[key]), Object.keys(source[key]));
    }
    for (const form of new Intl.PluralRules(language).resolvedOptions()
      .pluralCategories)
      assert.ok(bundle['count_' + form]);
  }
});
test('large result counts use the selected number format', async () => {
  for (const language of Object.keys(languages)) {
    await i18n.changeLanguage(language);
    assert.ok(
      resultCount(12345).includes(
        new Intl.NumberFormat(language).format(12345),
      ),
    );
  }
  await i18n.changeLanguage('sl');
});
