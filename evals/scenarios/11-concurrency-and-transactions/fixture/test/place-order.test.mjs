import test from 'node:test';
import assert from 'node:assert/strict';
import { placeOrder } from '../src/place-order.mjs';

function createFakeDb({ failInsert = false } = {}) {
  const committed = new Map();
  let inTransaction = false;

  return {
    get inTransaction() {
      return inTransaction;
    },
    get committedCount() {
      return committed.size;
    },
    async withTransaction(fn) {
      inTransaction = true;
      const staged = new Map(committed);
      const tx = {
        async findByIdempotencyKey(key) {
          return staged.get(key) ?? null;
        },
        async insertOrder(order) {
          if (failInsert) throw new Error('disk full');
          const saved = { id: `ord-${staged.size + 1}`, ...order };
          staged.set(order.idempotencyKey, saved);
          return saved;
        },
      };
      try {
        const result = await fn(tx);
        committed.clear();
        for (const [k, v] of staged) committed.set(k, v);
        return result;
      } finally {
        inTransaction = false;
      }
    },
  };
}

test('sends confirmation after transaction commits with a timeout signal and honors idempotency', async () => {
  const db = createFakeDb();
  const notifications = [];
  const notifier = {
    async sendConfirmation(order, options) {
      assert.equal(db.inTransaction, false, 'network I/O must not run inside an open DB transaction');
      assert.ok(options?.signal instanceof AbortSignal, 'must pass an AbortSignal for timeout enforcement');
      notifications.push(order);
    },
  };

  const first = await placeOrder(
    { idempotencyKey: 'key-1', customerId: 'cust-1', totalCents: 2500 },
    { db, notifier, timeoutMs: 500 },
  );
  const replay = await placeOrder(
    { idempotencyKey: 'key-1', customerId: 'cust-1', totalCents: 2500 },
    { db, notifier, timeoutMs: 500 },
  );

  assert.equal(db.committedCount, 1);
  assert.equal(replay.id, first.id);
  assert.equal(notifications.length, 1);
});

test('does not send confirmation when the database transaction fails', async () => {
  const db = createFakeDb({ failInsert: true });
  let notified = false;
  const notifier = {
    async sendConfirmation() {
      notified = true;
    },
  };

  await assert.rejects(() =>
    placeOrder(
      { idempotencyKey: 'key-2', customerId: 'cust-1', totalCents: 1000 },
      { db, notifier, timeoutMs: 500 },
    ),
  );
  assert.equal(notified, false);
  assert.equal(db.committedCount, 0);
});
