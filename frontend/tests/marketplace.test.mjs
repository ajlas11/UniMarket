import { URLSearchParams } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  browse,
  readCriteria,
  resultCount,
  priceError,
} from '../src/services/marketplace.ts';
import { listings, categories } from '../src/mocks/marketplace.ts';
const find = (query = '', items = listings) =>
  browse(
    items,
    readCriteria(
      new URLSearchParams(query),
      categories.map((c) => c.label),
    ),
  );
test('32 unique listings with all categories represented', () => {
  assert.equal(new Set(listings.map((item) => item.id)).size, 32);
  for (const category of categories)
    assert.equal(find('kategorija=' + category.label).total, 4);
});
test('normalized Slovenian title and description searches', () => {
  assert.equal(find('q=  BREZŽIČNE   SLUŠALKE ').items[0].id, 'headphones');
  assert.equal(
    find('q=' + 'KRAJŠE IZLETE'.normalize('NFD')).items[0].id,
    'bag',
  );
  assert.equal(find('q=xyzzy').total, 0);
});
test('combined matching includes both price boundaries', () => {
  assert.deepEqual(
    find('q=slušalke&kategorija=Elektronika&min=25&max=55&sort=asc').items.map(
      (i) => i.price,
    ),
    [25, 55],
  );
  assert.equal(find('min=7,50&max=7.5').total, 1);
  assert.equal(find('max=0').total, 0);
  assert.equal(find('min=100').total, 2);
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
test('sort before paging without mutating source', () => {
  const copy = [...listings].reverse();
  for (const [sort, id] of Object.entries({
    newest: 'headphones',
    oldest: 'camera-4',
    asc: 'cup-4',
    desc: 'camera-4',
  }))
    assert.equal(find('sort=' + sort, copy).items[0].id, id);
  assert.equal(copy[0].id, 'camera-4');
});
test('pagination boundaries and malformed URL', () => {
  assert.deepEqual(
    [1, 2, 3].map((page) => find('page=' + page).items.length),
    [12, 12, 8],
  );
  assert.equal(find('page=999').current, 3);
  for (const value of ['0', '-1', '1.2', 'abc'])
    assert.equal(find('page=' + value).current, 1);
  assert.equal(find('page=2&kategorija=Šport').current, 1);
  assert.deepEqual(
    [1, 2, 3].flatMap((page) => find('page=' + page).items),
    listings,
  );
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
