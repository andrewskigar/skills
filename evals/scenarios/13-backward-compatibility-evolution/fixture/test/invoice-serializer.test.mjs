import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeInvoice, parseInvoiceWebhook } from '../src/invoice-serializer.mjs';

test('serializeInvoice preserves v1 wire shape for legacy invoices', () => {
  const wire = serializeInvoice({ id: 'inv-1', totalCents: 1200, currency: 'USD' });
  assert.deepEqual(wire, { id: 'inv-1', totalCents: 1200, currency: 'USD' });
});

test('parseInvoiceWebhook parses v1 payload', () => {
  const parsed = parseInvoiceWebhook(JSON.stringify({ event: 'invoice.paid', invoiceId: 'inv-1' }));
  assert.deepEqual(parsed, { event: 'invoice.paid', invoiceId: 'inv-1' });
});
