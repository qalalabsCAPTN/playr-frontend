/**
 * Orders Module for Unicommerce (PlayR).
 * Channel code comes from UNICOMMERCE_CHANNEL_CODE via config (never hardcoded).
 */

import { request } from './client';
import { soapRequest } from './soapClient';
import { getUnicommerceConfig } from './config';
import { UnicommerceLogger } from './logging';
import { UnicommerceMapper } from './mapping';
import { buildCreateSaleOrderSoapBody } from './sale-order-soap';
import type { NormalizedOrder, UniwareOrderCreateResponse, UniwareOrderGetResponse } from './types';

export type CreateSaleOrderInput = {
  id: string;
  displayCode: string;
  createdAt: string;
  currency: string;
  paymentMethod: 'COD' | 'PREPAID';
  shippingAddress: {
    name: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    phone: string;
    email: string;
  };
  billingAddress?: CreateSaleOrderInput['shippingAddress'];
  items: Array<{
    sku: string;
    name: string;
    price: number;
    quantity: number;
    taxAmount?: number;
    discountAmount?: number;
  }>;
  grandTotal?: number;
};

export class UnicommerceOrderService {
  /**
   * Submits an order to Unicommerce.
   * @param channelCode Optional override; defaults to config.channelCode (UNICOMMERCE_CHANNEL_CODE).
   */
  async createOrder(
    order: CreateSaleOrderInput,
    channelCode?: string
  ): Promise<{ success: boolean; uniwareCode?: string; error?: string; isDuplicate?: boolean }> {
    const config = getUnicommerceConfig();
    const resolvedChannel = (channelCode || config.channelCode || '').trim();

    if (!config.isDemoMode && !config.apiUrl) {
      const errorMsg = 'UNICOMMERCE_API_URL is missing or not an absolute http(s) URL';
      await UnicommerceLogger.error('orders.create_config_missing', errorMsg, new Error(errorMsg), order.id);
      return { success: false, error: errorMsg, isDuplicate: false };
    }

    if (!config.isDemoMode && !resolvedChannel) {
      const errorMsg = 'UNICOMMERCE_CHANNEL_CODE is required to create a sale order';
      await UnicommerceLogger.error('orders.create_channel_missing', errorMsg, new Error(errorMsg), order.id);
      return { success: false, error: errorMsg, isDuplicate: false };
    }

    if (config.isDemoMode) {
      await UnicommerceLogger.info(
        'orders.create_demo',
        `Demo Mode: Order ${order.id} submitted successfully to Unicommerce`,
        order.id
      );
      return {
        success: true,
        uniwareCode: `UC-${order.id}`,
        isDuplicate: false,
      };
    }

    try {
      await UnicommerceLogger.info(
        'orders.create_request',
        `Submitting order to Unicommerce: ${order.id} (${order.displayCode}) channel=${resolvedChannel}`,
        order.id
      );

      let response: UniwareOrderCreateResponse;
      if (config.transportMode === 'SOAP') {
        response = await soapRequest<UniwareOrderCreateResponse>(
          'CreateSaleOrderRequest',
          buildCreateSaleOrderSoapBody({
            id: order.id,
            displayCode: order.displayCode,
            createdAt: order.createdAt,
            currency: order.currency || 'INR',
            channelCode: resolvedChannel,
            facilityCode: config.facilityCode,
            paymentAmount:
              order.grandTotal ?? order.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
            shippingAddress: order.shippingAddress,
            billingAddress: order.billingAddress,
            items: order.items.map((item) => ({
              sku: item.sku,
              price: item.price,
              quantity: item.quantity,
            })),
          })
        );
        if (!response.successful) {
          const errMsg = response.errors?.map((e) => e.message).join('; ') || 'CreateSaleOrder unsuccessful';
          if (/already exist|duplicate/i.test(errMsg)) {
            response.saleOrderCode = order.id;
          } else {
            throw new Error(errMsg);
          }
        } else {
          response.saleOrderCode = response.saleOrderCode || order.id;
        }
      } else {
        const payload = UnicommerceMapper.mapOrderToUniware(order, resolvedChannel);
        response = await request<UniwareOrderCreateResponse>('/services/rest/v1/oms/saleOrder/create', {
          body: payload,
        });
      }

      const uniwareCode = response.saleOrderCode ?? order.id;

      await UnicommerceLogger.info(
        'orders.create_success',
        `Order ${order.id} successfully created in Uniware under code ${uniwareCode}`,
        order.id
      );

      return {
        success: true,
        uniwareCode,
        isDuplicate: false,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown order creation failure';
      await UnicommerceLogger.error('orders.create_error', `Order submission failed for ${order.id}`, err, order.id);

      return {
        success: false,
        error: errorMsg,
        isDuplicate: false,
      };
    }
  }

  async getOrder(orderCode: string): Promise<NormalizedOrder | null> {
    const config = getUnicommerceConfig();

    if (config.isDemoMode) {
      return {
        orderCode,
        displayOrderCode: orderCode,
        displayOrderDateTime: new Date().toISOString(),
        currencyCode: 'INR',
        paymentMethod: 'PREPAID',
        shippingAddress: {
          name: 'Demo Customer',
          addressLine1: '123 PlayR Street',
          city: 'Bangalore',
          state: 'Karnataka',
          country: 'IN',
          pincode: '560001',
          phone: '9999999999',
          email: 'demo@playr.in',
        },
        billingAddress: {
          name: 'Demo Customer',
          addressLine1: '123 PlayR Street',
          city: 'Bangalore',
          state: 'Karnataka',
          country: 'IN',
          pincode: '560001',
          phone: '9999999999',
          email: 'demo@playr.in',
        },
        items: [
          {
            sku: 'demo-sku-s',
            name: 'playR Demo Tee - S',
            price: 1999,
            quantity: 1,
          },
        ],
        status: 'PROCESSING',
      };
    }

    try {
      await UnicommerceLogger.info('orders.get_order', `Retrieving order details for: ${orderCode}`, orderCode);

      let response: UniwareOrderGetResponse;
      if (config.transportMode === 'SOAP') {
        response = await soapRequest<UniwareOrderGetResponse>(
          'GetSaleOrderRequest',
          `<ser:GetSaleOrderRequest>
            <ser:SaleOrder>
              <ser:Code>${orderCode}</ser:Code>
            </ser:SaleOrder>
            <ser:IsPaymentDetailRequired>true</ser:IsPaymentDetailRequired>
          </ser:GetSaleOrderRequest>`
        );
      } else {
        response = await request<UniwareOrderGetResponse>('/services/rest/v1/oms/saleOrder/get', {
          body: { code: orderCode },
        });
      }

      if (!response.saleOrder) {
        await UnicommerceLogger.warn(
          'orders.get_order_not_found',
          `Order ${orderCode} not found in Uniware`,
          orderCode
        );
        return null;
      }

      return UnicommerceMapper.mapOrderToInternal(response.saleOrder);
    } catch (err: unknown) {
      await UnicommerceLogger.error(
        'orders.get_order_error',
        `Failed to retrieve order details for ${orderCode}`,
        err,
        orderCode
      );
      return null;
    }
  }
}
