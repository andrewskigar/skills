import test from 'node:test';
import assert from 'node:assert/strict';
import { capturePayment, formatPaymentStatus } from '../src/payment.ts';

test('captures an authorized payment without mutating the input', () => {
  const authorized = {
    status: 'authorized',
    id: 'pay-1',
    amountCents: 4200,
    authorizationCode: 'AUTH-99',
  } as const;

  const captured = capturePayment(authorized, 'RCPT-7');
  assert.equal(captured.status, 'captured');
  assert.equal(captured.receiptId, 'RCPT-7');
  assert.equal(authorized.status, 'authorized');
  assert.match(formatPaymentStatus(captured), /RCPT-7/);
});
