'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAccount } from '@/components/account/AccountProvider';

interface TicketReply {
  sender: string;
  text: string;
  timestamp: string;
}

interface SupportTicket {
  id: string;
  userId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  replies: TicketReply[];
}

const faqs = [
  {
    q: 'How long does shipping take?',
    a: 'Standard shipping takes 3-5 business days. Express shipping takes 1-2 business days. Personalized jersey orders may take an extra 48 hours.',
  },
  {
    q: 'What is the return policy?',
    a: '30-day hassle-free returns on unworn items with tags. Personalized jerseys are non-returnable unless defective.',
  },
  {
    q: 'How do I redeem rewards?',
    a: 'Open Account → Rewards, unlock a coupon, then apply it at checkout.',
  },
];

export default function AccountSupportPage() {
  const { profile, isLoading } = useAccount();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState('');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const fetchTickets = async () => {
    if (!profile?.id) return;
    setTicketsLoading(true);
    try {
      const res = await fetch(`/api/identity/users/${profile.id}/support-tickets`);
      if (res.ok) setTickets(await res.json());
    } catch {
      /* ignore */
    } finally {
      setTicketsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message || !profile) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/identity/users/${profile.id}/support-tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${profile.firstName} ${profile.lastName}`,
          email: profile.email,
          subject,
          message,
          priority,
        }),
      });
      if (res.ok) {
        setSubject('');
        setMessage('');
        setPriority('medium');
        setToast('Support ticket raised');
        await fetchTickets();
      } else {
        setToast('Failed to submit ticket');
      }
    } catch {
      setToast('Network error');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setToast(''), 2800);
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="acct-gate">
        <span className="acct-stat__label">Loading support…</span>
      </div>
    );
  }

  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      {toast && <div className="toast">{toast}</div>}

      <section className="page-hero" style={{ padding: 32 }}>
        <span className="page-hero__kicker">Help</span>
        <h1>Support center</h1>
        <p>Raise a ticket or browse FAQs.</p>
      </section>

      <div className="acct-row acct-row--8-4" style={{ maxWidth: 960, margin: '0 auto', padding: '0 16px', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">Submit a ticket</h2>
            </div>
            <form className="lmodal__form" onSubmit={handleCreateTicket}>
              <input
                required
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--fg)',
                }}
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Describe your issue"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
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
                {isSubmitting ? 'Submitting…' : 'Submit ticket'}
              </button>
            </form>
          </section>

          <section className="acct-panel">
            <div className="acct-panel__head">
              <h2 className="acct-panel__title">My tickets</h2>
              <span className="acct-panel__hint">{tickets.length}</span>
            </div>
            {ticketsLoading ? (
              <p className="acct-panel__hint">Loading…</p>
            ) : tickets.length === 0 ? (
              <div className="acct-empty">
                <span className="acct-empty__title">No tickets yet</span>
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="acct-list__row">
                  <div>
                    <div className="acct-list__title">{t.subject}</div>
                    <div className="acct-list__meta">
                      {t.status} · {t.priority} · {new Date(t.createdAt).toLocaleDateString('en-IN')}
                    </div>
                    <p className="acct-stat__sub" style={{ marginTop: 6 }}>
                      {t.message}
                    </p>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        <section className="acct-panel">
          <div className="acct-panel__head">
            <h2 className="acct-panel__title">FAQ</h2>
          </div>
          {faqs.map((f, i) => (
            <button
              key={f.q}
              type="button"
              className="acct-list__row"
              style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 0, cursor: 'pointer' }}
              onClick={() => setActiveFaq(activeFaq === i ? null : i)}
            >
              <div>
                <div className="acct-list__title">{f.q}</div>
                {activeFaq === i && <p className="acct-stat__sub" style={{ marginTop: 8 }}>{f.a}</p>}
              </div>
            </button>
          ))}
          <Link href="/account/returns" className="acct-link" style={{ marginTop: 12, display: 'block' }}>
            Returns & exchanges →
          </Link>
          <Link href="/account?tab=orders" className="acct-link" style={{ marginTop: 8, display: 'block' }}>
            Order history →
          </Link>
        </section>
      </div>
    </main>
  );
}
