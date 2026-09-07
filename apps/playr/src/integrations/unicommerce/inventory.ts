/**
 * Inventory Module for Unicommerce (PlayR).
 */

import { request } from './client';
import { soapRequest } from './soapClient';
import { getUnicommerceConfig } from './config';
import { UnicommerceLogger } from './logging';
import type { UniwareInventorySnapshotResponse, UniwareInventoryAdjustResponse } from './types';

export class UnicommerceInventoryService {
  async getInventorySnapshot(
    skus?: string[],
    updatedSinceInMinutes?: number
  ): Promise<Array<{ sku: string; stock: number; blocked: number }>> {
    const config = getUnicommerceConfig();

    if (config.isDemoMode) {
      const targetSkus = skus || ['demo-sku-s', 'demo-sku-m', 'demo-sku-l'];
      return targetSkus.map((sku) => ({
        sku,
        stock: 50,
        blocked: 2,
      }));
    }

    try {
      await UnicommerceLogger.info(
        'inventory.get_snapshot',
        `Fetching inventory snapshot for ${skus ? skus.length : 'all'} SKUs`
      );

      let response: UniwareInventorySnapshotResponse;
      if (config.transportMode === 'SOAP') {
        const skusXml = skus
          ? skus.map((sku) => `<ser:ItemType><ser:ItemSKU>${sku}</ser:ItemSKU></ser:ItemType>`).join('')
          : '';
        const sinceXml =
          skus && skus.length > 0
            ? ''
            : `<ser:UpdatedSinceInMinutes>${updatedSinceInMinutes ?? 480}</ser:UpdatedSinceInMinutes>`;
        response = await soapRequest<UniwareInventorySnapshotResponse>(
          'GetInventorySnapshotRequest',
          `<ser:GetInventorySnapshotRequest>
            <ser:ItemTypes>${skusXml}</ser:ItemTypes>
            ${sinceXml}
          </ser:GetInventorySnapshotRequest>`
        );
      } else {
        const body: { itemTypeSKUs?: string[]; updatedSinceInMinutes?: number } = {
          itemTypeSKUs: skus,
        };
        if (!(skus && skus.length > 0)) {
          body.updatedSinceInMinutes = updatedSinceInMinutes ?? 480;
        } else if (updatedSinceInMinutes != null) {
          body.updatedSinceInMinutes = updatedSinceInMinutes;
        }
        response = await request<UniwareInventorySnapshotResponse>(
          '/services/rest/v1/inventory/inventorySnapshot/get',
          { body }
        );
      }

      const snapshots = response.inventorySnapshots || [];
      return snapshots.map((s) => ({
        sku: s.itemTypeSKU,
        stock: s.inventory,
        blocked: s.blocked,
      }));
    } catch (err: unknown) {
      await UnicommerceLogger.error(
        'inventory.get_snapshot_error',
        'Failed to retrieve inventory snapshot from Unicommerce',
        err
      );
      throw err;
    }
  }

  async adjustInventory(params: {
    sku: string;
    quantity: number;
    adjustmentType: 'ADD' | 'REMOVE' | 'REPLACE';
    remarks?: string;
  }): Promise<boolean> {
    const config = getUnicommerceConfig();

    if (config.isDemoMode) {
      await UnicommerceLogger.info(
        'inventory.adjust_demo',
        `Demo Mode: Adjusted inventory for SKU ${params.sku} by ${params.quantity} (${params.adjustmentType})`
      );
      return true;
    }

    try {
      await UnicommerceLogger.info(
        'inventory.adjust_stock',
        `Adjusting stock for SKU ${params.sku} by ${params.quantity} (${params.adjustmentType})`,
        params.sku
      );

      let response: UniwareInventoryAdjustResponse;
      if (config.transportMode === 'SOAP') {
        response = await soapRequest<UniwareInventoryAdjustResponse>(
          'InventoryAdjustmentRequest',
          `<ser:InventoryAdjustmentRequest>
            <ser:FacilityContext>${config.facilityCode}</ser:FacilityContext>
            <ser:ItemSKU>${params.sku}</ser:ItemSKU>
            <ser:Quantity>${params.quantity}</ser:Quantity>
            <ser:ShelfCode>DEFAULT</ser:ShelfCode>
            <ser:AdjustmentType>${params.adjustmentType}</ser:AdjustmentType>
            <ser:InventoryType>GOOD_INVENTORY</ser:InventoryType>
            <ser:Remarks>${params.remarks ?? 'Adjusted via PlayR commerce service'}</ser:Remarks>
          </ser:InventoryAdjustmentRequest>`
        );
      } else {
        response = await request<UniwareInventoryAdjustResponse>('/services/rest/v1/inventory/adjust/bulk', {
          body: {
            inventoryAdjustments: [
              {
                itemSKU: params.sku,
                quantity: params.quantity,
                inventoryType: 'GOOD_INVENTORY',
                adjustmentType: params.adjustmentType,
                remarks: params.remarks ?? 'Adjusted via PlayR commerce service',
                facilityCode: config.facilityCode,
              },
            ],
          },
        });
      }

      const result = response.adjustmentResults?.[0];
      if (result && result.successful) {
        return true;
      }
      throw new Error(
        result ? `${result.errorCode}: ${result.errorMessage}` : 'Response did not contain adjustment results'
      );
    } catch (err: unknown) {
      await UnicommerceLogger.error(
        'inventory.adjust_stock_error',
        `Failed to adjust stock for SKU ${params.sku}`,
        err,
        params.sku
      );
      return false;
    }
  }
}
