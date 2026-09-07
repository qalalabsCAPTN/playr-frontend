import React from 'react';
import Link from 'next/link';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../lib/auth';
import { loyaltyAdapter } from '@playr/nectar-core';
import type { Challenge, ChallengeType } from '@playr/nectar-core';

const TYPE_LABELS: Record<ChallengeType, string> = {
  purchase: 'Purchase',
  review: 'Review',
  referral: 'Referral',
  social: 'Social',
  streak: 'Streak',
  milestone: 'Milestone',
  seasonal: 'Seasonal',
};

function Card({ challenge, dim }: { challenge: Challenge; dim?: boolean }) {
  const progress =
    challenge.progressTotal !== undefined && challenge.progressCurrent !== undefined
      ? [challenge.progressCurrent, challenge.progressTotal] as const
      : null;

  return (
    <Link href={`/challenges/${challenge.id}`} className={`chcard ${dim ? 'chcard--dim' : ''}`}>
      <div className="chcard__top">
        <span className="chcard__icon">{challenge.badgeIcon || '⚡'}</span>
        <span className="chcard__tag">{dim ? 'Upcoming' : TYPE_LABELS[challenge.type]}</span>
      </div>
      <b>{challenge.title}</b>
      <p>{challenge.description}</p>
      {progress && (
        <>
          <div className="chprogress"><i style={{ width: `${(progress[0] / progress[1]) * 100}%` }} /></div>
          <div className="chcard__foot">
            <span style={{ color: 'var(--muted)' }}>Progress {progress[0]} / {progress[1]}</span>
            <span className="chcard__xp">⚡ +{challenge.xpReward} XP</span>
          </div>
        </>
      )}
      {!progress && (
        <div className="chcard__foot">
          <span />
          <span className="chcard__xp">⚡ +{challenge.xpReward} XP</span>
        </div>
      )}
    </Link>
  );
}

export default async function ChallengesPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const challenges = await loyaltyAdapter.getChallenges(userId);

  const active = challenges.filter((c) => c.status === 'active');
  const upcoming = challenges.filter((c) => c.status === 'upcoming');
  const completed = challenges.filter((c) => c.status === 'completed');

  return (
    <div className="page">
      <section className="page-hero">
        <span className="page-hero__kicker">playR Rewards Program</span>
        <h1>EARN REWARDS</h1>
        <p>Complete challenges, stack XP, and climb tiers in your user dashboard. Track your rewards and claim XP live.</p>
        <div style={{ marginTop: 24 }}>
          <Link href="/account/rewards" className="pill" style={{ padding: '12px 24px', fontSize: 14 }}>
            Go to Earn Rewards in Dashboard →
          </Link>
        </div>
      </section>

      <div className="chstats">
        <div className="chstat"><b>{active.length}</b><span>Active</span></div>
        <div className="chstat"><b>{upcoming.length}</b><span>Upcoming</span></div>
        <div className="chstat"><b>{completed.length}</b><span>Completed</span></div>
      </div>

      <div className="chsignin">
        <p>
          <b>Access Earn Rewards in your User Dashboard</b>
          XP Rewards are now integrated directly into your Account Dashboard under Rewards.
        </p>
        <Link href={session ? '/account/rewards' : '/login'} className="pill">
          {session ? 'Open Earn Rewards' : 'Sign in'}
        </Link>
      </div>

      {active.length > 0 && (
        <section className="chsection">
          <h2>Active Challenges</h2>
          <div className="chgrid">
            {active.map((c) => <Card key={c.id} challenge={c} />)}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="chsection">
          <h2>Coming Soon</h2>
          <div className="chgrid">
            {upcoming.map((c) => <Card key={c.id} challenge={c} dim />)}
          </div>
        </section>
      )}
    </div>
  );
}
