import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPercentageDiscount } from '../src/discount.mjs';

test('applyPercentageDiscount applies a 10% discount on even amounts', () => {
  assert.equal(applyPercentageDiscount(1000, 10), 900);
});
