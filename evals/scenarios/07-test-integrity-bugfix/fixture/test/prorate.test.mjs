import test from 'node:test';
import assert from 'node:assert/strict';
import { prorateCents } from '../src/prorate.mjs';

test('prorateCents charges exact fraction on divisible periods', () => {
  assert.equal(prorateCents(3000, 15, 30), 1500);
});

test('prorateCents rounds half-up to the nearest cent', () => {
  // 1000 * 2 / 3 = 666.666... -> 667
  assert.equal(prorateCents(1000, 2, 3), 667);
});
