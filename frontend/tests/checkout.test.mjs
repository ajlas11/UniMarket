import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkoutDetails,
  fields,
  payments,
  quote,
  savedAddress,
  validField,
} from '../src/services/checkout.ts';
import { session } from '../src/services/session.ts';
import { catalog } from '../src/services/catalog.ts';
import { listings } from '../src/mocks/marketplace.ts';
import { shopping, total } from '../src/services/shopping.ts';
import { signIn } from './support/server.mjs';

catalog.receive(listings);
test('quotes include one delivery fee and sum exact cents', () => {
  for (const [delivery, shipping, grandTotal] of [
    ['standard', 3.99, 14.09],
    ['express', 6.99, 17.09],
    ['locker', 2.49, 12.59],
    ['pickup', 0, 10.1],
  ]) {
    assert.deepEqual(quote(10.1, delivery), {
      subtotal: 10.1,
      shipping,
      grandTotal,
    });
  }
});
test('delivery requires all address fields and valid methods', () => {
  const choice = {
    delivery: 'standard',
    payment: 'paypal',
    address: savedAddress,
  };
  for (const key of fields) {
    assert.equal(
      checkoutDetails(1, {
        ...choice,
        address: { ...savedAddress, [key]: '  ' },
      }),
      undefined,
    );
  }
  for (const [field, value] of [
    ['phone', '+123'],
    ['phone', '123abc456'],
    ['houseNumber', 'abc'],
    ['postalCode', 'xyz'],
    ['city', '123'],
  ])
    assert.equal(validField(field, value), false);
  assert.ok(validField('firstName', 'Ѓорѓи'));
  assert.equal(
    checkoutDetails(1, { ...choice, delivery: 'invalid' }),
    undefined,
  );
  assert.equal(
    checkoutDetails(1, { ...choice, payment: 'invalid' }),
    undefined,
  );
  for (const payment of payments)
    assert.equal(checkoutDetails(1, { ...choice, payment }).payment, payment);
});
test('pickup omits the address and free pickup needs no payment', () => {
  const pickup = { delivery: 'pickup', payment: 'cash' };
  assert.equal(checkoutDetails(0, pickup).payment, null);
  assert.equal(
    checkoutDetails(0, { ...pickup, address: savedAddress }).address,
    undefined,
  );
  assert.equal(checkoutDetails(10, pickup).payment, 'cash');
  assert.equal(
    checkoutDetails(0, { ...pickup, delivery: 'locker', address: savedAddress })
      .grandTotal,
    2.49,
  );
});
test('invalid checkout preserves the cart; confirmation snapshots the order and address', async () => {
  await signIn(1);
  const items = catalog.snapshot().slice(0, 2);
  for (const item of items) shopping.add(item.id);
  const selection = { delivery: 'express', payment: 'applePay' };
  assert.equal(shopping.confirm(items, selection), undefined);
  assert.equal(shopping.snapshot().cart.length, 2);
  assert.equal(shopping.snapshot().orders.length, 0);
  const address = { ...savedAddress };
  const id = shopping.confirm(items, { ...selection, address });
  address.city = 'Maribor';
  const { orders, cart } = shopping.snapshot();
  assert.ok(id);
  assert.equal(cart.length, 0);
  assert.equal(orders[0].id, id);
  assert.deepEqual(orders[0].details, {
    ...selection,
    address: savedAddress,
    ...quote(total(items), 'express'),
  });
  assert.equal(shopping.confirm(items, { ...selection, address }), undefined);
  session.logout();
});
