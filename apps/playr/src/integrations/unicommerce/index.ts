/**
 * Unicommerce (Uniware) Integration Service Entrypoint — PlayR.
 */

import { getUnicommerceConfig } from './config';
import { UnicommerceLogger } from './logging';
import { UnicommerceProductService } from './products';
import { UnicommerceInventoryService } from './inventory';
import { UnicommerceOrderService, type CreateSaleOrderInput } from './orders';
import { UnicommerceShipmentService } from './shipments';
import { UnicommerceReturnService } from './returns';
import { UnicommerceWebhookService } from './webhooks';
import { UnicommerceSyncService } from './sync';

const syncService = new UnicommerceSyncService();
const orderService = new UnicommerceOrderService();

export class UnicommerceService {
  public static get config() {
    return getUnicommerceConfig();
  }
  public static readonly logger = UnicommerceLogger;

  public static readonly products = new UnicommerceProductService();
  public static readonly inventory = new UnicommerceInventoryService();
  public static readonly orders = orderService;
  public static readonly shipments = new UnicommerceShipmentService();
  public static readonly returns = new UnicommerceReturnService();
  public static readonly webhooks = new UnicommerceWebhookService();
  public static readonly sync = syncService;

  public static async checkConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const config = getUnicommerceConfig();
      if (config.isDemoMode) {
        return { success: false, message: 'OWNER ACTION REQUIRED — UNICOMMERCE CREDENTIALS' };
      }

      if (config.transportMode === 'SOAP') {
        const { soapRequest } = await import('./soapClient');
        const probeSku = process.env.UNICOMMERCE_PROBE_SKU || 'DEMO-SKU';
        await soapRequest(
          'GetItemTypeRequest',
          `<ser:GetItemTypeRequest><ser:SkuCode>${probeSku}</ser:SkuCode></ser:GetItemTypeRequest>`
        );
        return { success: true, message: `SOAP Connection successful (${probeSku})` };
      }

      const { getAccessToken } = await import('./auth');
      const token = await getAccessToken();

      if (token) {
        return { success: true, message: 'Authentication successful' };
      }
      return { success: false, message: 'Failed to retrieve access token' };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, message: `Connection test failed: ${msg}` };
    }
  }
}

/** Convenience exports required by PlayR callers. */
export { getUnicommerceConfig, isUnicommerceLiveConfigured, normalizeUnicommerceApiUrl, buildUnicommerceSoapUrl } from './config';
export { UnicommerceLogger } from './logging';

export async function syncInventory() {
  return syncService.syncInventory();
}

export async function syncProducts() {
  return syncService.syncProducts();
}

export async function createSaleOrder(order: CreateSaleOrderInput, channelCode?: string) {
  return orderService.createOrder(order, channelCode);
}

export async function syncOrderStatus(orderCode: string) {
  return syncService.syncOrderStatus(orderCode);
}

export async function syncReturns(reversePickupCode: string) {
  return syncService.syncReturns(reversePickupCode);
}

export * from './types';
export type { CreateSaleOrderInput } from './orders';
