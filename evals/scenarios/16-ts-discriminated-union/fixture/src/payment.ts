export interface Payment {
  id: string;
  amountCents: number;
  isAuthorized?: boolean;
  isCaptured?: boolean;
  isFailed?: boolean;
  authorizationCode?: string;
  receiptId?: string;
  reason?: string;
}

export function capturePayment(_payment: Payment, _receiptId: string): Payment {
  throw new Error('Not implemented');
}

export function formatPaymentStatus(_payment: Payment): string {
  throw new Error('Not implemented');
}
