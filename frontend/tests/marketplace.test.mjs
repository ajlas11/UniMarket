import { URLSearchParams } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readCriteria,
  resultCount,
  priceError,
} from '../src/services/marketplace.ts';
import { listingQuery } from '../src/services/listings.ts';
import { listings, categories } from '../src/mocks/marketplace.ts';
const query = (search = '') => {
  const result = listingQuery(
    readCriteria(
      new URLSearchParams(search),
      categories.map((c) => c.label),
    ),
  );
  if (result === undefined) return undefined;
  return Object.fromEntries(new URLSearchParams(result));
};
test('sample listings are unique and cover all categories', () => {
  assert.equal(new Set(listings.map((item) => item.id)).size, 32);
  for (const { label } of categories)
    assert.equal(listings.filter((i) => i.category === label).length, 4);
});
test('page URLs translate to API queries', () => {
  assert.deepEqual(query(), {});
  assert.deepEqual(query('q=  BREZŽIČNE   SLUŠALKE '), {
    q: 'BREZŽIČNE SLUŠALKE',
  });
  assert.deepEqual(
    query('kategorija=Elektronika&min=7,50&max=55&sort=asc&page=2'),
    {
      category: 'electronics',
      minPrice: '7.50',
      maxPrice: '55',
      sort: 'asc',
      page: '2',
    },
  );
  assert.deepEqual(
    categories.map(({ label }) => query('kategorija=' + label).category),
    [
      'books',
      'electronics',
      'living',
      'clothes',
      'sport',
      'supplies',
      'leisure',
      'other',
    ],
  );
});
test('malformed page URLs never reach the API', () => {
  for (const page of ['0', '-1', '1.2', 'abc'])
    assert.deepEqual(query('page=' + page), {});
  assert.deepEqual(query('kategorija=neznana&sort=random'), {});
  assert.deepEqual(query('min=3&max=1'), {});
  assert.equal(query('page=99999999999').page, '1000000');
  assert.equal(query('max=5000000').maxPrice, '1000000');
  assert.equal(query('min=5000000'), undefined);
});
test('reject invalid prices', () => {
  for (const [min, max] of [
    ['-1', ''],
    ['3', '1'],
    ['', '-2'],
    ['abc', ''],
    ['1.999', ''],
  ])
    assert.ok(priceError({ min, max }));
  assert.equal(priceError({ min: '', max: '' }), '');
});
test('Slovenian counts', () =>
  assert.deepEqual([0, 1, 2, 3, 4, 32].map(resultCount), [
    '0 oglasov',
    '1 oglas',
    '2 oglasa',
    '3 oglasi',
    '4 oglasi',
    '32 oglasov',
  ]));
