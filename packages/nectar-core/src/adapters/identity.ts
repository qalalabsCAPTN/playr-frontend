import { NectarTenantClient, nectarClient } from './tenant';
import { UserProfile, Order } from '../commerce/account';
import { getDbUserById, getDbOrdersByUserId } from '../db/db';

function sameOriginIdentityUrl(path: string): string {
  return path.startsWith('/') ? path : `/${path}`;
}

export class NectarIdentityAdapter {
  private client: NectarTenantClient;

  constructor(client: NectarTenantClient = nectarClient) {
    this.client = client;
  }

  async getProfile(userId: string): Promise<UserProfile> {
    if (typeof window === 'undefined') {
      const user = await getDbUserById(userId);
      if (user) return user;
      throw new Error(`User not found: ${userId}`);
    }

    const res = await fetch(sameOriginIdentityUrl(`/api/identity/users/${userId}`), {
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(`getProfile failed: ${res.status}`);
    }
    return res.json();
  }

  async getOrders(userId: string): Promise<Order[]> {
    if (typeof window === 'undefined') {
      return (await getDbOrdersByUserId(userId)) as Order[];
    }

    const res = await fetch(sameOriginIdentityUrl(`/api/identity/users/${userId}/orders`), {
      credentials: 'include',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return [];
      throw new Error(`getOrders failed: ${res.status}`);
    }
    return res.json();
  }
}

export const identityAdapter = new NectarIdentityAdapter();
