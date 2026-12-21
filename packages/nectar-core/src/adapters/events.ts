import { NectarTenantClient, nectarClient } from './tenant';

export interface PurchaseCompletedPayload {
  orderId: string;
  userId: string;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  timestamp: string;
  items: Array<{
    productId: string;
    quantity: number;
    price: number;
  }>;
}

export class NectarEventPublisher {
  private client: NectarTenantClient;

  constructor(client: NectarTenantClient = nectarClient) {
    this.client = client;
  }

  async emitPurchaseCompleted(payload: PurchaseCompletedPayload): Promise<void> {
    // PlayR production path is HMAC POST /v1/events via nectar_outbox.
    // Never emit the unsigned legacy /api/events/purchase.completed contract.
    console.info(
      `[NECTAR] skip unsigned publisher for order ${payload.orderId} — use PlayR outbox`
    );
  }
}

export const eventPublisher = new NectarEventPublisher();
