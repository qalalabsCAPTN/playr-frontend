/* eslint-disable no-unused-vars */
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { loyaltyAdapter } from '@playr/nectar-core';
import type { LeaderboardEntry } from '@playr/nectar-core';

type Period = 'all' | 'monthly' | 'weekly';

const PERIOD_LABELS: Record<Period, string> = {
  all: 'All Time',
  monthly: 'This Month',
  weekly: 'This Week',
};

export default function LeaderboardPage() {
  const { data: session } = useSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const [period, setPeriod] = useState<Period>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    loyaltyAdapter.getLeaderboard(period, 50, userId).then((data) => {
      setEntries(data);
      setIsLoading(false);
    });
  }, [period, userId]);

  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <section className="page-hero" style={{ padding: 32 }}>
        <span className="page-hero__kicker">playR XP</span>
        <h1>Leaderboard</h1>
        <p>Climb the ranks with challenges and purchases.</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
          <Link href="/challenges" className="pill">
            Challenges
          </Link>
          <Link href="/account?tab=rewards" className="pill pill--ghost">
            Rewards
          </Link>
        </div>
      </section>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 16px' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              className={period === p ? 'pill' : 'pill pill--ghost'}
              onClick={() => setPeriod(p)}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>

        <section className="acct-panel">
          <div className="acct-panel__head">
            <h2 className="acct-panel__title">{PERIOD_LABELS[period]}</h2>
            <span className="acct-panel__hint">{entries.length} athletes</span>
          </div>

          {isLoading ? (
            <p className="acct-panel__hint">Loading rankings…</p>
          ) : entries.length === 0 ? (
            <div className="acct-empty">
              <span className="acct-empty__title">No rankings yet</span>
              <Link href="/challenges" className="pill" style={{ marginTop: 12 }}>
                Start a challenge
              </Link>
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.userId} className="acct-list__row">
                <span className="acct-stat__value" style={{ fontSize: 16, minWidth: 36 }}>
                  #{entry.rank}
                </span>
                <div style={{ flex: 1 }}>
                  <div className="acct-list__title">
                    {entry.displayName}
                    {entry.isCurrentUser ? ' (you)' : ''}
                  </div>
                  <div className="acct-list__meta">{entry.tierName}</div>
                </div>
                <span className="acct-list__amount">{entry.totalXP.toLocaleString('en-IN')} XP</span>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
