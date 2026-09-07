'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shipment, MockLogisticsService } from '@playr/nectar-core';

export default function TrackingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchShipment = async () => {
      setIsLoading(true);
      const data = await MockLogisticsService.getShipment(resolvedParams.id);
      setShipment(data);
      setIsLoading(false);
    };
    fetchShipment();
  }, [resolvedParams.id]);

  if (isLoading) {
    return (
      <div className="acct-gate">
        <span className="acct-stat__label">Loading shipment…</span>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="acct-empty" style={{ padding: 48 }}>
        <span className="acct-empty__title">Shipment not found</span>
        <span className="acct-empty__sub">No shipment for ID: {resolvedParams.id}</span>
        <Link href="/account/tracking" className="pill" style={{ marginTop: 16 }}>
          Back to tracking
        </Link>
      </div>
    );
  }

  const isDelivered = shipment.currentStatus === 'Delivered';

  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <section className="page-hero" style={{ padding: 32 }}>
        <Link href="/account/tracking" className="acct-link">
          ← Back to search
        </Link>
        <span className="page-hero__kicker" style={{ display: 'block', marginTop: 12 }}>
          Tracking
        </span>
        <h1>Order #{shipment.orderId}</h1>
        <p>
          {shipment.id} · ETA {new Date(shipment.estimatedDelivery).toLocaleDateString('en-IN')}
        </p>
        <span
          className={
            isDelivered
              ? 'acct-status acct-status--delivered'
              : 'acct-status acct-status--shipped'
          }
          style={{ marginTop: 12, display: 'inline-flex' }}
        >
          {shipment.currentStatus}
        </span>
      </section>

      <div className="acct-row acct-row--8-4" style={{ maxWidth: 960, margin: '0 auto', padding: '0 16px' }}>
        <section className="acct-panel">
          <div className="acct-panel__head">
            <h2 className="acct-panel__title">Milestones</h2>
          </div>
          {shipment.milestones.map((milestone) => (
            <div key={milestone.id} className="acct-list__row">
              <div>
                <div className="acct-list__title">{milestone.description}</div>
                <div className="acct-list__meta">
                  {milestone.isCompleted
                    ? `${new Date(milestone.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · ${milestone.location}`
                    : 'Pending'}
                </div>
              </div>
              <span
                className={
                  milestone.isCompleted
                    ? 'acct-status acct-status--delivered'
                    : 'acct-status acct-status--pending'
                }
              >
                {milestone.isCompleted ? 'Done' : 'Soon'}
              </span>
            </div>
          ))}
        </section>

        <section className="acct-panel">
          <div className="acct-panel__head">
            <h2 className="acct-panel__title">Need help?</h2>
          </div>
          <Link href={`/account/orders/${shipment.orderId}`} className="acct-link" style={{ display: 'block', marginBottom: 10 }}>
            View order details
          </Link>
          <Link href="/account/returns" className="acct-link" style={{ display: 'block', marginBottom: 10 }}>
            Request return
          </Link>
          <Link href="/account/support" className="acct-link" style={{ display: 'block' }}>
            Contact support
          </Link>
        </section>
      </div>
    </main>
  );
}
