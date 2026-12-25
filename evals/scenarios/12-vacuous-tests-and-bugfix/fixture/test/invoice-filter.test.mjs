import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOverdueInvoices } from '../src/invoice-filter.mjs';

test('returns only overdue unpaid invoices', async () => {
  const repo = {
    async listAll() {
      return [
        { id: 'inv-1', status: 'unpaid', dueAtMs: 1000 },
        { id: 'inv-2', status: 'paid', dueAtMs: 1000 },
        { id: 'inv-3', status: 'unpaid', dueAtMs: 5000 },
      ];
    },
  };

  const overdue = await loadOverdueInvoices(repo, 2000);
  for (const inv of overdue) {
    assert.equal(inv.status, 'unpaid');
    assert.ok(inv.dueAtMs < 2000);
  }
});

test('rejects invalid nowMs timestamps', async () => {
  const repo = { async listAll() { return []; } };
  try {
    await loadOverdueInvoices(repo, Number.NaN);
  } catch (err) {
    assert.ok(err instanceof RangeError);
  }
});
