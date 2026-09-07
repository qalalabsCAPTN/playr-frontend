'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useAccount } from '@/components/account/AccountProvider';
import { formatPrice } from '@/lib/bluorng-data';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

function statusClass(s: string) {
  if (s === 'delivered') return 'acct-status acct-status--delivered';
  if (s === 'shipped') return 'acct-status acct-status--shipped';
  if (s === 'cancelled' || s === 'refunded') return 'acct-status acct-status--cancelled';
  return 'acct-status acct-status--pending';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { orders, isLoading } = useAccount();

  if (isLoading) {
    return (
      <div className="acct-gate">
        <span className="acct-stat__label">Loading order…</span>
      </div>
    );
  }

  const order = orders.find((o) => o.id === resolvedParams.id);

  if (!order) {
    return (
      <div className="acct-empty" style={{ padding: 48 }}>
        <span className="acct-empty__title">Order not found</span>
        <span className="acct-empty__sub">This order may have been removed or the link is invalid.</span>
        <Link href="/account?tab=orders" className="pill" style={{ marginTop: 16 }}>
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="acct" style={{ padding: '24px 0 48px' }}>
      <div className="acct-main" style={{ gridColumn: '1 / -1', maxWidth: 960, margin: '0 auto', width: '100%' }}>
        <header className="acct-head" style={{ marginBottom: 24 }}>
          <div>
            <Link href="/account?tab=orders" className="acct-link">
              ← Back to orders
            </Link>
            <h1 className="acct-id__name" style={{ marginTop: 8 }}>
              Order #{order.displayId}
            </h1>
            <p className="acct-panel__hint">Placed on {formatDate(order.date)}</p>
          </div>
          <span className={statusClass(order.status)}>
            {STATUS_LABELS[order.status] ?? order.status}
          </span>
        </header>

        <div className="acct-row acct-row--8-4">
          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Items</h2>
              <span className="acct-panel__hint">{order.items.length} items</span>
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="acct-list__row" style={{ alignItems: 'center' }}>
                <img
                  src={item.imageSrc}
                  alt={item.title}
                  width={72}
                  height={72}
                  style={{ borderRadius: 8, objectFit: 'cover', background: 'var(--chip)' }}
                />
                <div style={{ flex: 1 }}>
                  <div className="acct-list__title">{item.title}</div>
                  <div className="acct-list__meta">
                    {item.colorName ? `${item.colorName} · ` : ''}
                    Size {item.size} · Qty {item.quantity}
                    {item.isPersonalized ? ` · ${item.playerName} (${item.playerNumber})` : ''}
                  </div>
                </div>
                <div className="acct-list__amount">{formatPrice(item.price * item.quantity)}</div>
              </div>
            ))}
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Summary</h2>
            </div>
            <div className="acct-list__row">
              <span className="acct-stat__label">Subtotal</span>
              <span className="acct-stat__value">{formatPrice(order.total)}</span>
            </div>
            <div className="acct-list__row">
              <span className="acct-stat__label">Shipping</span>
              <span className="acct-stat__value">Free</span>
            </div>
            <div className="acct-list__row">
              <span className="acct-stat__label">Total</span>
              <span className="acct-stat__value" style={{ fontSize: 20 }}>
                {formatPrice(order.total)}
              </span>
            </div>
            <Link href={`/account/tracking/${order.id}`} className="pill" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}>
              Track package
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
