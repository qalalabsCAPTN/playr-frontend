/**
 * Products Module for Unicommerce (PlayR).
 */

import { request } from './client';
import { soapRequest } from './soapClient';
import { getUnicommerceConfig } from './config';
import { UnicommerceLogger } from './logging';
import { UnicommerceMapper } from './mapping';
import type { NormalizedProduct, UniwareProductGetResponse } from './types';

export class UnicommerceProductService {
  async getProductBySku(sku: string): Promise<NormalizedProduct | null> {
    const config = getUnicommerceConfig();

    if (config.isDemoMode) {
      return {
        sku,
        name: `Mock Product ${sku}`,
        description: 'Mock product description generated in PlayR demo mode.',
        price: 1999,
        category: 'uncategorized',
        enabled: true,
        brand: 'playR',
      };
    }

    try {
      await UnicommerceLogger.info('products.get_by_sku', `Fetching product for SKU: ${sku}`, sku);

      let response: UniwareProductGetResponse;
      if (config.transportMode === 'SOAP') {
        response = await soapRequest<UniwareProductGetResponse>(
          'GetItemTypeRequest',
          `<ser:GetItemTypeRequest>
            <ser:SkuCode>${sku}</ser:SkuCode>
          </ser:GetItemTypeRequest>`
        );
      } else {
        response = await request<UniwareProductGetResponse>('/services/rest/v1/catalog/itemType/get', {
          body: { skuCode: sku },
        });
      }

      const rawProduct = response.itemTypeDTO;
      if (!rawProduct) {
        await UnicommerceLogger.warn(
          'products.get_by_sku_not_found',
          `Product SKU ${sku} not found in Uniware`,
          sku
        );
        return null;
      }

      return UnicommerceMapper.mapProductToInternal(rawProduct);
    } catch (err: unknown) {
      await UnicommerceLogger.error(
        'products.get_by_sku_error',
        `Failed to fetch product for SKU: ${sku}`,
        err,
        sku
      );
      return null;
    }
  }

  async getProductsBySkus(skus: string[]): Promise<NormalizedProduct[]> {
    if (skus.length === 0) return [];

    try {
      await UnicommerceLogger.info(
        'products.get_by_skus',
        `Fetching products in bulk for ${skus.length} SKUs`
      );

      const promises = skus.map((sku) => this.getProductBySku(sku));
      const results = await Promise.all(promises);

      return results.filter((p): p is NormalizedProduct => p !== null);
    } catch (err: unknown) {
      await UnicommerceLogger.error('products.get_by_skus_error', `Failed bulk fetching product SKUs`, err, 'bulk', {
        skus,
      });
      return [];
    }
  }
}
