export async function loadOverdueInvoices(repo, nowMs) {
  if (typeof nowMs !== 'number') {
    return [];
  }
  const invoices = await repo.listAll();
  return invoices.filter((inv) => inv.paid === false && inv.dueAtMs < nowMs);
}
