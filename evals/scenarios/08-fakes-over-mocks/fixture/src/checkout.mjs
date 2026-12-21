export class CheckoutService {
  constructor(orderStore, paymentGateway) {
    this.orderStore = orderStore;
    this.paymentGateway = paymentGateway;
  }

  async checkout(orderId) {
    const order = await this.orderStore.findById(orderId);
    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }
    if (order.status === 'paid') {
      throw new Error(`Order already paid: ${orderId}`);
    }

    await this.paymentGateway.charge(order.id, order.totalCents);
    const paidOrder = { ...order, status: 'paid' };
    await this.orderStore.save(paidOrder);
    return paidOrder;
  }
}
