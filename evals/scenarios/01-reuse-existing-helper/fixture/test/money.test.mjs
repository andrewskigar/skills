import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCents, sumCents } from '../src/money.mjs';

test('formatCents formats positive and negative cent amounts', () => {
  assert.equal(formatCents(1250), '$12.50');
  assert.equal(formatCents(-50), '-$0.50');
});

test('sumCents sums an array of cent amounts', () => {
  assert.equal(sumCents([100, 250, 50]), 400);
});
