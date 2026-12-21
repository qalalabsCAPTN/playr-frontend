'use client';

import type { XPState } from '@playr/nectar-core';

const formatNum = (n: number) => n.toLocaleString('en-IN');

type Props = {
  xpState: XPState | null;
};

export function XPProgressCard({ xpState }: Props) {
  if (!xpState) {
    return (
      <section className="acct-panel">
        <span className="acct-stat__label">XP &amp; tier</span>
        <p className="acct-stat__sub">NECTAR data unavailable.</p>
      </section>
    );
  }

  const progress = xpState.progressPercent ?? 0;

  return (
    <section className="acct-panel">
      <div className="acct-panel__head">
        <h2 className="acct-panel__title">XP journey</h2>
        <span className="acct-panel__hint">
          {formatNum(xpState.totalXP ?? 0)} XP
        </span>
      </div>
      <div className="acct-progress">
        <div className="acct-progress__track">
          <div className="acct-progress__fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="acct-journey__marks">
          <span className="reached">{xpState.currentTier.name}</span>
          {xpState.nextTier ? <span>{xpState.nextTier.name}</span> : <span>Max</span>}
        </div>
      </div>
      <p className="acct-stat__sub" style={{ marginTop: 10 }}>
        {xpState.nextTier && xpState.xpToNextTier != null
          ? `${formatNum(xpState.xpToNextTier)} XP to ${xpState.nextTier.name}`
          : 'Maximum tier achieved'}
      </p>
    </section>
  );
}
