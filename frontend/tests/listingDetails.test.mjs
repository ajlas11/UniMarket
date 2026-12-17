import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findListing,
  relatedListings,
} from '../src/services/listingDetails.ts';
import { listings } from '../src/mocks/marketplace.ts';
test('exact lookup works for every card and rejects missing or partial IDs', () => {
  for (const item of listings)
    assert.equal(findListing(listings, item.id), item);
  for (const id of [undefined, '', 'head', 'invalid'])
    assert.equal(findListing(listings, id), undefined);
});
test('related listings exclude the current ID and other categories', () => {
  for (const item of listings) {
    const related = relatedListings(listings, { ...item });
    assert.equal(related.length, 3);
    assert.ok(
      related.every(
        (other) => other.id !== item.id && other.category === item.category,
      ),
    );
  }
});
test('related listings respect a four-item limit and empty groups', () => {
  const [item] = listings;
  const others = Array.from({ length: 6 }, (_, i) => ({
    ...item,
    id: String(i),
  }));
  assert.deepEqual(relatedListings([item], item), []);
  assert.deepEqual(
    relatedListings([item, ...others], item),
    others.slice(0, 4),
  );
});
test('detail service resolves metadata and missing records', async () => {
  const { loadListing } = await import('../src/services/listingDetails.ts');
  assert.ok((await loadListing(listings, listings[0].id)).listing.location);
  assert.equal((await loadListing([], 'missing')).listing, undefined);
});
