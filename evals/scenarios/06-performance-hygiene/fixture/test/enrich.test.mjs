import test from 'node:test';
import assert from 'node:assert/strict';
import { enrichOrders } from '../src/enrich.mjs';

test('enrichOrders filters blocked customers and batches customer lookup in one query', async () => {
  let queryCount = 0;
  const customers = new Map([
    ['c1', { id: 'c1', name: 'Alice' }],
    ['c2', { id: 'c2', name: 'Bob' }],
    ['c3', { id: 'c3', name: 'Carol' }],
  ]);

  const db = {
    async findCustomer(id) {
      queryCount++;
      return customers.get(id) ?? null;
    },
    async findCustomersByIds(ids) {
      queryCount++;
      return ids.map((id) => customers.get(id)).filter(Boolean);
    },
  };

  const orders = Array.from({ length: 100 }, (_, i) => ({
    id: `ord-${i}`,
    customerId: i % 3 === 0 ? 'c3' : i % 2 === 0 ? 'c1' : 'c2',
  }));

  const result = await enrichOrders(orders, ['c3'], db);

  assert.equal(result.length, 66);
  assert.ok(result.every((o) => o.customer && o.customer.id === o.customerId));
  assert.ok(queryCount <= 1, `expected at most 1 DB query, got ${queryCount}`);
});
