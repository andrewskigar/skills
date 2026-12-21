import test from 'node:test';
import assert from 'node:assert/strict';
import { createToken, isTokenExpired } from '../src/token.mjs';

test('token expires after ttlMs (flaky wall-clock wait)', async () => {
  const token = createToken('user-1', 30);
  assert.equal(isTokenExpired(token), false);
  await new Promise((resolve) => setTimeout(resolve, 45));
  assert.equal(isTokenExpired(token), true);
});
