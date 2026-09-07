'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAccount } from '@/components/account/AccountProvider';

interface ReturnRequest {
  id: string;
  orderId: string;
  productTitle: string;
  reason: string;
  type: 'return' | 'exchange';
  status: string;
  timestamp: string;
  imageSrc: string;
}

export default function AccountReturnsPage() {
  const { orders, isLoading } = useAccount();
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [isRaisingRequest, setIsRaisingRequest] = useState(false);
  const [selectedOrderItem, setSelectedOrderItem] = useState('');
  const [claimType, setClaimType] = useState<'return' | 'exchange'>('return');
  const [reason, setReason] = useState('Size exchange');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const deliveredOrders = orders.filter((o) => o.status === 'delivered');
  const returnableItems: Array<{
    id: string;
    title: string;
    imageSrc: string;
    orderDisplayId: string;
    orderId: string;
  }> = [];

  deliveredOrders.forEach((o) => {
    o.items.forEach((item) => {
      returnableItems.push({
        id: `${o.id}-${item.id}`,
        title: `${item.title} (Size: ${item.size})`,
        imageSrc: item.imageSrc,
        orderDisplayId: o.displayId,
        orderId: o.id,
      });
    });
  });

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderItem) {
      setToast('Select an item to return');
      setTimeout(() => setToast(''), 2500);
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      const selectedObj = returnableItems.find((r) => r.id === selectedOrderItem);
      if (selectedObj) {
        setReturns((prev) => [
          {
            id: `RET-${Math.floor(10000 + Math.random() * 90000)}`,
            orderId: selectedObj.orderDisplayId,
            productTitle: selectedObj.title,
            reason: `${reason} — ${details}`,
            type: claimType,
            status: 'Claim Submitted',
            timestamp: new Date().toISOString(),
            imageSrc: selectedObj.imageSrc,
          },
          ...prev,
        ]);
        setToast('Return request submitted');
        setIsRaisingRequest(false);
        setSelectedOrderItem('');
        setDetails('');
      }
      setIsSubmitting(false);
      setTimeout(() => setToast(''), 2800);
    }, 800);
  };

  if (isLoading) {
    return (
      <div className="acct-gate">
        <span className="acct-stat__label">Loading returns…</span>
      </div>
    );
  }

  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      {toast && <div className="toast">{toast}</div>}

      <section className="page-hero" style={{ padding: 32 }}>
        <span className="page-hero__kicker">Orders</span>
        <h1>Returns & exchanges</h1>
        <p>Start a claim for delivered items.</p>
        {returnableItems.length > 0 && (
          <button
            type="button"
            className="pill"
            style={{ marginTop: 16 }}
            onClick={() => setIsRaisingRequest(!isRaisingRequest)}
          >
            {isRaisingRequest ? 'Cancel' : 'Request return'}
          </button>
        )}
      </section>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {isRaisingRequest && (
          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Raise return request</h2>
            </div>
            <form className="lmodal__form" onSubmit={handleSubmitRequest}>
              <select
                required
                value={selectedOrderItem}
                onChange={(e) => setSelectedOrderItem(e.target.value)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--fg)',
                }}
              >
                <option value="">Choose item…</option>
                {returnableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} · {item.orderDisplayId}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className={claimType === 'return' ? 'pill' : 'pill pill--ghost'}
                  onClick={() => setClaimType('return')}
                >
                  Return
                </button>
                <button
                  type="button"
                  className={claimType === 'exchange' ? 'pill' : 'pill pill--ghost'}
                  onClick={() => setClaimType('exchange')}
                >
                  Exchange
                </button>
              </div>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
              />
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Additional details"
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--fg)',
                  fontFamily: 'inherit',
                }}
              />
              <button type="submit" className="lmodal__submit" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting…' : 'Submit request'}
              </button>
            </form>
          </section>
        )}

        <section className="acct-panel">
          <div className="acct-panel__head">
            <h2 className="acct-panel__title">Your claims</h2>
            <span className="acct-panel__hint">{returns.length}</span>
          </div>
          {returns.length === 0 ? (
            <div className="acct-empty">
              <span className="acct-empty__title">No return claims yet</span>
              <span className="acct-empty__sub">
                {returnableItems.length === 0
                  ? 'Delivered orders will appear here for returns.'
                  : 'Use Request return to start a claim.'}
              </span>
              <Link href="/account?tab=orders" className="pill" style={{ marginTop: 12 }}>
                View orders
              </Link>
            </div>
          ) : (
            returns.map((r) => (
              <div key={r.id} className="acct-list__row">
                <img
                  src={r.imageSrc}
                  alt=""
                  width={56}
                  height={56}
                  style={{ borderRadius: 8, objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <div className="acct-list__title">{r.productTitle}</div>
                  <div className="acct-list__meta">
                    {r.id} · {r.orderId} · {r.type} · {r.reason}
                  </div>
                </div>
                <span className="acct-status acct-status--pending">{r.status}</span>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
