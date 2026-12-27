import test from 'node:test';
import assert from 'node:assert/strict';
import { findListing } from '../src/services/listingDetails.ts';
import { listings } from '../src/mocks/marketplace.ts';
test('exact lookup works for every card and rejects missing or partial IDs', () => {
  for (const item of listings)
    assert.equal(findListing(listings, item.id), item);
  for (const id of [undefined, '', 'head', 'invalid'])
    assert.equal(findListing(listings, id), undefined);
});
