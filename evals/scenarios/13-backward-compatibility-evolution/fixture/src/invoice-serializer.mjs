export function serializeInvoice(invoice) {
  return {
    id: invoice.id,
    totalCents: invoice.totalCents,
    currency: invoice.currency,
  };
}

export function parseInvoiceWebhook(rawPayload) {
  const data = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
  if (!data || typeof data !== 'object') {
    throw new TypeError('Webhook payload must be an object');
  }
  const keys = Object.keys(data);
  if (keys.some((k) => k !== 'event' && k !== 'invoiceId')) {
    throw new TypeError('Unexpected webhook field');
  }
  if (typeof data.event !== 'string' || typeof data.invoiceId !== 'string') {
    throw new TypeError('Missing event or invoiceId');
  }
  return { event: data.event, invoiceId: data.invoiceId };
}
