'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useAccount } from '@/components/account/AccountProvider';
import { LoyaltyBalanceCard } from '@/components/loyalty/LoyaltyBalanceCard';
import { XPProgressCard } from '@/components/loyalty/XPProgressCard';
import { LoyaltyErrorPanel, LoyaltyEmptyPanel } from '@/components/account/LoyaltyStatePanels';
import LoginModal from '@/components/auth/LoginModal';
import type { Order, WalletState, RewardsState, XPState, UserProfile } from '@playr/nectar-core';

type TabKey =
  | 'overview'
  | 'wallet'
  | 'rewards'
  | 'xp'
  | 'referrals'
  | 'activity'
  | 'orders'
  | 'addresses'
  | 'settings';

const TABS: TabKey[] = [
  'overview',
  'wallet',
  'rewards',
  'xp',
  'referrals',
  'activity',
  'orders',
  'addresses',
  'settings',
];

const formatNum = (n: number) => n.toLocaleString('en-IN');
const formatPrice = (n: number) => '₹' + n.toLocaleString('en-IN');
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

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
  return 'acct-status';
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 7a7 7 0 0 0-14 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function IconWallet() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="6" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16 13h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function IconGift() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="8" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M7 3a3 3 0 0 1 5 2 3 3 0 0 1 5-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function IconPackage() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="m20.5 7-8.5 5-8.5-5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 22V12M3.5 7v10a1 1 0 0 0 .5.87l7.5 4.33a1 1 0 0 0 1 0l7.5-4.33a1 1 0 0 0 .5-.87V7l-8.5-5L3.5 7Z" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
function IconMapPin() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 22s-7-5.686-7-11a7 7 0 0 1 14 0c0 5.314-7 11-7 11Z" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconStar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.8 6.7 19l1-5.8-4.2-4.1 5.9-.9L12 3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M16 11a4 4 0 1 0-8 0M4 20a6 6 0 0 1 12 0M20 8v6M23 11h-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function IconActivity() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16M4 12h10M4 18h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const NAV: { key: TabKey; label: string; icon: () => React.ReactElement }[] = [
  { key: 'overview', label: 'Overview', icon: IconUser },
  { key: 'wallet', label: 'My Wallet', icon: IconWallet },
  { key: 'rewards', label: 'My Rewards', icon: IconGift },
  { key: 'xp', label: 'My XP & Tier', icon: IconStar },
  { key: 'referrals', label: 'My Referrals', icon: IconUsers },
  { key: 'activity', label: 'My Activity', icon: IconActivity },
  { key: 'orders', label: 'Orders', icon: IconPackage },
  { key: 'addresses', label: 'Addresses', icon: IconMapPin },
  { key: 'settings', label: 'Settings', icon: IconSettings },
];

type AddressLike = {
  id?: string;
  label?: string;
  name?: string;
  line1?: string;
  addressLine1?: string;
  line2?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  pinCode?: string;
  phone?: string;
  is_primary?: boolean;
  isPrimary?: boolean;
};

function Gate({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="acct-gate">
      <span className="acct-head__eyebrow">My Account</span>
      <h1>Sign in to playR</h1>
      <p>Access your wallet, XP rewards, orders, saved addresses and faster checkout — all in one place.</p>
      <button type="button" className="pill" onClick={onSignIn}>
        Sign in / Create account
      </button>
    </div>
  );
}

function WalletTab({
  wallet,
  rewards,
  xpState,
  loyaltyError,
  onRetry,
}: {
  wallet: WalletState | null;
  rewards: RewardsState | null;
  xpState: XPState | null;
  loyaltyError: string | null;
  onRetry: () => void;
}) {
  if (loyaltyError && !wallet) {
    return <LoyaltyErrorPanel message={loyaltyError} onRetry={onRetry} />;
  }
  const balance = wallet?.balance ?? 0;
  const txs = wallet?.transactions ?? [];
  const tierLabel = rewards?.tier ? rewards.tier.charAt(0).toUpperCase() + rewards.tier.slice(1) : 'Member';
  const progress = xpState?.progressPercent ?? 0;

  return (
    <>
      <div className="acct-row acct-row--8-4">
        <LoyaltyBalanceCard
          balance={balance}
          tierLabel={xpState?.currentTier.name ?? tierLabel}
        />
        <section className="acct-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <span className="acct-stat__label">Currency</span>
            <span className="acct-stat__value" style={{ fontSize: 16 }}>
              {wallet?.currency ?? 'INR'}
            </span>
          </div>
          <div>
            <span className="acct-stat__label">Rewards points</span>
            <span className="acct-stat__value">{formatNum(rewards?.points ?? 0)}</span>
          </div>
          <div>
            <span className="acct-stat__label">Transactions</span>
            <span className="acct-stat__value" style={{ fontSize: 16 }}>
              {txs.length}
            </span>
          </div>
        </section>
      </div>

      <XPProgressCard xpState={xpState} />

      <div className="acct-row acct-row--3">
        <div className="acct-quick" style={{ cursor: 'default' }}>
          <span className="acct-quick__title">Top up</span>
          <span className="acct-quick__desc">Add funds to your playR wallet for faster checkout.</span>
          <Link href="/account?tab=wallet" className="acct-quick__cta">
            Manage wallet
          </Link>
        </div>
        <div className="acct-quick" style={{ cursor: 'default' }}>
          <span className="acct-quick__title">Purchases</span>
          <span className="acct-quick__desc">Earn rewards on every order.</span>
          <Link href="/collections" className="acct-quick__cta">
            Browse drops
          </Link>
        </div>
        <div className="acct-quick" style={{ cursor: 'default' }}>
          <span className="acct-quick__title">Challenges</span>
          <span className="acct-quick__desc">Complete quests for bonus XP.</span>
          <Link href="/challenges" className="acct-quick__cta">
            View challenges
          </Link>
        </div>
      </div>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Transaction log</h2>
          <span className="acct-panel__hint">{txs.length} entries</span>
        </div>
        {txs.length === 0 ? (
          <div className="acct-empty">
            <span className="acct-empty__title">No transactions yet</span>
            <span className="acct-empty__sub">Wallet activity will show up here.</span>
          </div>
        ) : (
          <div className="acct-list">
            {txs.map((t) => (
              <div key={t.id} className="acct-list__row">
                <div className="acct-list__main">
                  <div className="acct-list__title">{t.description}</div>
                  <div className="acct-list__sub">
                    {t.type} · {formatDate(t.date)}
                  </div>
                </div>
                <span
                  className={`acct-list__amount ${
                    t.type === 'credit' ? 'acct-list__amount--in' : 'acct-list__amount--out'
                  }`}
                >
                  {t.type === 'credit' ? '+' : '−'}
                  {formatPrice(Math.abs(t.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function RewardsTab({
  rewards,
  xpState,
  loyaltyError,
  onRetry,
}: {
  rewards: RewardsState | null;
  xpState: XPState | null;
  loyaltyError: string | null;
  onRetry: () => void;
}) {
  if (loyaltyError && !rewards) {
    return <LoyaltyErrorPanel message={loyaltyError} onRetry={onRetry} />;
  }
  const tierLabel = rewards?.tier ? rewards.tier.charAt(0).toUpperCase() + rewards.tier.slice(1) : 'Member';
  const progress = xpState?.progressPercent ?? 0;
  const rewardTxs = rewards?.transactions ?? [];

  return (
    <>
      <div className="acct-row acct-row--3">
        <div className="acct-panel">
          <span className="acct-stat__label">Tier</span>
          <span className="acct-stat__value">{xpState?.currentTier.name ?? tierLabel}</span>
          <p className="acct-stat__sub">Loyalty status</p>
          {xpState?.nextTier && (
            <div className="acct-progress" style={{ marginTop: 14 }}>
              <div className="acct-progress__track">
                <div className="acct-progress__fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="acct-stat__sub">
                {formatNum(xpState.xpToNextTier ?? 0)} XP to {xpState.nextTier.name}
              </p>
            </div>
          )}
        </div>
        <div className="acct-panel">
          <span className="acct-stat__label">Rewards points</span>
          <span className="acct-stat__value">{formatNum(rewards?.points ?? 0)}</span>
          <p className="acct-stat__sub">Spendable loyalty points</p>
        </div>
        <div className="acct-panel">
          <span className="acct-stat__label">Experience points</span>
          <span className="acct-stat__value">{formatNum(xpState?.totalXP ?? 0)} XP</span>
          <p className="acct-stat__sub">Total XP earned</p>
        </div>
      </div>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <div>
            <h2 className="acct-panel__title">Earn rewards</h2>
            <p className="acct-stat__sub" style={{ marginTop: 4 }}>
              Complete challenges, stack XP, and unlock exclusive playR perks.
            </p>
          </div>
          <span className="acct-badge acct-badge--accent">Challenges</span>
        </div>
        <div className="acct-row acct-row--3">
          <div className="acct-stat acct-stat--chip">
            <span className="acct-stat__value" style={{ fontSize: 15 }}>Active challenges</span>
            <p className="acct-stat__sub">Quests, streaks, and seasonal missions live on the challenges page.</p>
            <div style={{ marginTop: 10 }}>
              <Link href="/challenges" className="pill">
                Open challenges
              </Link>
            </div>
          </div>
          <div className="acct-stat acct-stat--chip">
            <span className="acct-stat__value" style={{ fontSize: 15 }}>Redeem rewards</span>
            <p className="acct-stat__sub">
              {rewards?.nextTierPoints
                ? `${formatNum(rewards.nextTierPoints)} pts to next rewards tier.`
                : 'Keep earning to unlock more.'}
            </p>
            <div style={{ marginTop: 10 }}>
              <Link href="/account?tab=rewards" className="pill pill--ghost">
                Rewards hub
              </Link>
            </div>
          </div>
          <div className="acct-stat acct-stat--chip">
            <span className="acct-stat__value" style={{ fontSize: 15 }}>Referrals</span>
            <p className="acct-stat__sub">Invite your crew and earn bonus XP when they shop.</p>
            <div style={{ marginTop: 10 }}>
              <Link href="/challenges" className="pill pill--ghost">
                View referral quests
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Points activity</h2>
          <span className="acct-panel__hint">{rewardTxs.length} entries</span>
        </div>
        {rewardTxs.length === 0 ? (
          <div className="acct-empty">
            <span className="acct-empty__title">No rewards activity</span>
            <span className="acct-empty__sub">Earn points on orders and challenges.</span>
            <Link href="/challenges" className="pill" style={{ marginTop: 8 }}>
              Browse challenges
            </Link>
          </div>
        ) : (
          <div className="acct-list">
            {rewardTxs.map((t) => (
              <div key={t.id} className="acct-list__row">
                <div className="acct-list__main">
                  <div className="acct-list__title">{t.description}</div>
                  <div className="acct-list__sub">
                    {t.type} · {formatDate(t.date)}
                  </div>
                </div>
                <span
                  className={`acct-list__amount ${
                    t.type === 'earned' ? 'acct-list__amount--in' : 'acct-list__amount--out'
                  }`}
                >
                  {t.type === 'earned' ? '+' : '−'}
                  {formatNum(Math.abs(t.points))} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function OrdersTab({ orders }: { orders: Order[] }) {
  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.total, 0);
  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const inTransit = orders.filter((o) => o.status === 'shipped').length;

  return (
    <>
      <div className="acct-row acct-row--4">
        <div className="acct-stat acct-stat--chip">
          <span className="acct-stat__label">Total orders</span>
          <span className="acct-stat__value">{orders.length}</span>
        </div>
        <div className="acct-stat acct-stat--chip">
          <span className="acct-stat__label">Total spent</span>
          <span className="acct-stat__value">{formatPrice(totalSpent)}</span>
        </div>
        <div className="acct-stat acct-stat--chip">
          <span className="acct-stat__label">Delivered</span>
          <span className="acct-stat__value acct-stat__value--good">{delivered}</span>
        </div>
        <div className="acct-stat acct-stat--chip">
          <span className="acct-stat__label">In transit</span>
          <span className="acct-stat__value">{inTransit}</span>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="acct-empty">
          <span className="acct-empty__title">No orders yet</span>
          <span className="acct-empty__sub">When you place an order, it will appear here.</span>
          <Link href="/collections" className="pill" style={{ marginTop: 8 }}>
            Shop drops
          </Link>
        </div>
      ) : (
        orders.map((o) => (
          <article key={o.id} className="acct-order">
            <div className="acct-order__head">
              <div>
                <div className="acct-order__id">#{o.displayId || o.id.slice(0, 8).toUpperCase()}</div>
                <div className="acct-order__date">{formatDate(o.date)}</div>
              </div>
              <span className={statusClass(o.status)}>{STATUS_LABELS[o.status] ?? o.status}</span>
            </div>
            <div className="acct-order__foot">
              <span className="acct-order__total">{formatPrice(o.total)}</span>
              <Link href={`/account/orders/${o.id}`} className="acct-link">
                View details
              </Link>
            </div>
          </article>
        ))
      )}
    </>
  );
}

function AddressesTab({ profile }: { profile: UserProfile }) {
  const addresses: AddressLike[] = ((profile as UserProfile & { addresses?: AddressLike[] }).addresses) || [];

  return (
    <>
      {addresses.length === 0 ? (
        <div className="acct-empty">
          <span className="acct-empty__title">No saved addresses</span>
          <span className="acct-empty__sub">Add a delivery address for faster checkout.</span>
          <Link href="/account?tab=addresses" className="pill" style={{ marginTop: 8 }}>
            Manage addresses
          </Link>
        </div>
      ) : (
        <>
          {addresses.map((a, i) => {
            const primary = a.is_primary || a.isPrimary || i === 0;
            const line1 = a.line1 || a.addressLine1 || '';
            const line2 = a.line2 || a.addressLine2 || '';
            const pin = a.pincode || a.pinCode || '';
            return (
              <article key={a.id || `addr-${i}`} className={`acct-addr${primary ? ' acct-addr--primary' : ''}`}>
                <div className="acct-addr__head">
                  <span className="acct-addr__label">
                    {a.label || 'Address'}
                    {primary && <span className="acct-badge acct-badge--accent">Primary</span>}
                  </span>
                </div>
                <div className="acct-addr__body">
                  {a.name && <p>{a.name}</p>}
                  {line1 && <p>{line1}</p>}
                  {line2 && <p>{line2}</p>}
                  {(a.city || a.state || pin) && (
                    <p>
                      {[a.city, a.state].filter(Boolean).join(', ')}
                      {pin ? ` — ${pin}` : ''}
                    </p>
                  )}
                  {a.phone && <p>{a.phone}</p>}
                </div>
              </article>
            );
          })}
          <Link href="/account?tab=addresses" className="acct-link" style={{ marginTop: 4 }}>
            Manage all addresses →
          </Link>
        </>
      )}
    </>
  );
}

function SettingsTab({ profile }: { profile: UserProfile }) {
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const displayName = `${profile.firstName} ${profile.lastName}`.trim();

  return (
    <>
      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Identity</h2>
        </div>
        <div className="acct-info-row">
          <span>Display name</span>
          <span>{displayName}</span>
        </div>
        <div className="acct-info-row">
          <span>Email</span>
          <span>{profile.email}</span>
        </div>
        <div className="acct-info-row">
          <span>Mobile</span>
          <span>{profile.phone || '—'}</span>
        </div>
        <div className="acct-info-row">
          <span>Member since</span>
          <span>{profile.memberSince}</span>
        </div>
        <div style={{ marginTop: 16 }}>
          <Link href="/account?tab=settings" className="pill">
            Edit settings
          </Link>
        </div>
      </section>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Quick links</h2>
        </div>
        <div className="acct-info-row">
          <span>Profile</span>
          <Link href="/account?tab=overview" className="acct-link">
            Open
          </Link>
        </div>
        <div className="acct-info-row">
          <span>Wishlist</span>
          <Link href="/account/wishlist" className="acct-link">
            Open
          </Link>
        </div>
        <div className="acct-info-row">
          <span>Support</span>
          <Link href="/account/support" className="acct-link">
            Open
          </Link>
        </div>
      </section>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Session</h2>
        </div>
        {!confirmSignOut ? (
          <button type="button" className="pill pill--ghost" onClick={() => setConfirmSignOut(true)}>
            Sign out
          </button>
        ) : (
          <div>
            <p className="acct-quick__desc" style={{ marginBottom: 12 }}>
              Are you sure you want to sign out?
            </p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <button type="button" className="pill" onClick={() => signOut({ callbackUrl: '/' })}>
                Yes, sign out
              </button>
              <button type="button" className="acct-link" onClick={() => setConfirmSignOut(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

function OverviewTab({
  profile,
  orders,
  wallet,
  rewards,
  xpState,
  setTab,
}: {
  profile: UserProfile;
  orders: Order[];
  wallet: WalletState | null;
  rewards: RewardsState | null;
  xpState: XPState | null;
  // eslint-disable-next-line no-unused-vars -- callback type for tab navigation
  setTab: (key: TabKey) => void;
}) {
  const displayName = `${profile.firstName} ${profile.lastName}`.trim();
  const tierLabel = xpState?.currentTier.name
    ?? (rewards?.tier ? rewards.tier.charAt(0).toUpperCase() + rewards.tier.slice(1) : 'Member');
  const progress = xpState?.progressPercent ?? 0;
  const recent = orders.slice(0, 3);

  return (
    <>
      <div className="acct-row acct-row--8-4">
        <section className="acct-panel">
          <div className="acct-id__top">
            <div>
              <span className="acct-stat__label">Member profile</span>
              <h2 className="acct-id__name">{displayName}</h2>
            </div>
            <span className="acct-badge acct-badge--accent">{tierLabel} tier</span>
          </div>
          <div className="acct-progress">
            <div className="acct-progress__head">
              <span className="acct-progress__label">
                {xpState?.nextTier
                  ? `Progression to ${xpState.nextTier.name}`
                  : 'Maximum tier achieved'}
              </span>
              <span className="acct-progress__pct">{Math.round(progress)}%</span>
            </div>
            <div className="acct-progress__track">
              <div className="acct-progress__fill" style={{ width: `${progress}%` }} />
            </div>
            {xpState?.nextTier && (
              <div className="acct-progress__ends">
                <span>{xpState.currentTier.name}</span>
                <span>{xpState.nextTier.name}</span>
              </div>
            )}
          </div>
          <div className="acct-id__meta">
            <div>
              <span className="acct-id__meta-label">XP</span>
              <span className="acct-id__meta-value">{formatNum(xpState?.totalXP ?? 0)}</span>
            </div>
            <div>
              <span className="acct-id__meta-label">Rewards</span>
              <span className="acct-id__meta-value">{formatNum(rewards?.points ?? 0)} pts</span>
            </div>
            <div>
              <span className="acct-id__meta-label">Email</span>
              <span className="acct-id__meta-value">{profile.email}</span>
            </div>
            <div>
              <span className="acct-id__meta-label">Member since</span>
              <span className="acct-id__meta-value">{profile.memberSince}</span>
            </div>
          </div>
        </section>
        <section className="acct-wallet">
          <div>
            <span className="acct-wallet__label">Universal wallet</span>
            <div className="acct-wallet__amount">
              {wallet ? formatPrice(wallet.balance) : '—'}
            </div>
            <div className="acct-wallet__tier">{tierLabel} tier</div>
          </div>
          <button type="button" className="pill pill--light" onClick={() => setTab('wallet')}>
            Manage wallet
          </button>
        </section>
      </div>

      <div className="acct-row acct-row--3">
        <button type="button" className="acct-quick" onClick={() => setTab('orders')} style={{ textAlign: 'left' }}>
          <span className="acct-quick__icon">
            <IconPackage />
          </span>
          <span className="acct-quick__title">Your orders</span>
          <span className="acct-quick__desc">Track your latest pickups and past drops.</span>
          <span className="acct-quick__cta">View orders</span>
        </button>
        <button type="button" className="acct-quick" onClick={() => setTab('addresses')} style={{ textAlign: 'left' }}>
          <span className="acct-quick__icon">
            <IconMapPin />
          </span>
          <span className="acct-quick__title">Saved addresses</span>
          <span className="acct-quick__desc">Manage where your orders get delivered.</span>
          <span className="acct-quick__cta">Manage addresses</span>
        </button>
        <button type="button" className="acct-quick" onClick={() => setTab('rewards')} style={{ textAlign: 'left' }}>
          <span className="acct-quick__icon">
            <IconGift />
          </span>
          <span className="acct-quick__title">Earn rewards</span>
          <span className="acct-quick__desc">Complete challenges and stack XP.</span>
          <span className="acct-quick__cta">View rewards</span>
        </button>
      </div>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Recent orders</h2>
          <button type="button" className="acct-link" onClick={() => setTab('orders')}>
            View all
          </button>
        </div>
        {recent.length === 0 ? (
          <div className="acct-empty" style={{ padding: '28px 16px' }}>
            <span className="acct-empty__title">No orders yet</span>
            <Link href="/collections" className="acct-link">
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="acct-list">
            {recent.map((o) => (
              <div key={o.id} className="acct-list__row">
                <div className="acct-list__main">
                  <div className="acct-list__title">#{o.displayId || o.id.slice(0, 8).toUpperCase()}</div>
                  <div className="acct-list__sub">
                    {formatDate(o.date)} · {STATUS_LABELS[o.status] ?? o.status}
                  </div>
                </div>
                <Link href={`/account/orders/${o.id}`} className="acct-list__amount">
                  {formatPrice(o.total)}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="acct-panel">
        <div className="acct-panel__head">
          <h2 className="acct-panel__title">Your streets</h2>
          <span className="acct-panel__hint">Community</span>
        </div>
        <div className="acct-row acct-row--4">
          {[
            { t: 'Leaderboards', d: 'Compete for the top', href: '/challenges' },
            { t: 'Drops', d: 'Upcoming releases', href: '/collections' },
            { t: 'Referrals', d: 'Invite your crew', href: '/challenges' },
            { t: 'Quests', d: 'Complete missions', href: '/challenges' },
          ].map((c) => (
            <Link key={c.t} href={c.href} className="acct-stat acct-stat--chip">
              <span className="acct-stat__label">{c.d}</span>
              <span className="acct-stat__value" style={{ fontSize: 16 }}>
                {c.t}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

function XpTierTab({
  xpState,
  loyaltyError,
  onRetry,
}: {
  xpState: XPState | null;
  loyaltyError: string | null;
  onRetry: () => void;
}) {
  if (loyaltyError && !xpState) {
    return <LoyaltyErrorPanel message={loyaltyError} onRetry={onRetry} />;
  }
  return <XPProgressCard xpState={xpState} />;
}

function ReferralsTab() {
  const [code, setCode] = React.useState('');
  const [shareUrl, setShareUrl] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/nectar/referrals', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) {
          setError(res.status === 401 ? 'Sign in to view referrals.' : 'Could not load referrals.');
          return;
        }
        const json = (await res.json()) as { code?: string; shareUrl?: string };
        setCode(json.code ?? '');
        setShareUrl(json.shareUrl ?? '');
      } catch {
        setError('Could not load referrals.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoyaltyEmptyPanel title="Loading referrals…" sub="Fetching your invite code." />;
  if (error) return <LoyaltyErrorPanel message={error} />;
  if (!code) {
    return (
      <LoyaltyEmptyPanel title="No referral code" sub="Your invite code will appear when NECTAR identity is linked." />
    );
  }

  return (
    <section className="acct-panel">
      <div className="acct-panel__head">
        <h2 className="acct-panel__title">Invite your crew</h2>
      </div>
      <p className="acct-stat__sub">Share this code — rewards land in NECTAR when friends shop.</p>
      <div className="acct-info-row" style={{ marginTop: 16 }}>
        <span>Your code</span>
        <strong>{code}</strong>
      </div>
      {shareUrl ? (
        <div className="acct-info-row">
          <span>Share link</span>
          <span style={{ fontSize: 12, wordBreak: 'break-all' }}>{shareUrl}</span>
        </div>
      ) : null}
      <button
        type="button"
        className="pill"
        style={{ marginTop: 16 }}
        onClick={() => navigator.clipboard.writeText(shareUrl || code)}
      >
        Copy invite
      </button>
    </section>
  );
}

function ActivityTab() {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [source, setSource] = React.useState<string | null>(null);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/nectar/activity', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) {
          setError(res.status === 401 ? 'Sign in to view activity.' : 'Could not load activity.');
          return;
        }
        const json = (await res.json()) as { source?: string };
        setSource(json.source ?? 'unavailable');
        if (json.source !== 'nectar') {
          setError('NECTAR activity is temporarily unavailable.');
        }
      } catch {
        setError('Could not load activity.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoyaltyEmptyPanel title="Loading activity…" sub="Fetching ledger from NECTAR." />;
  if (error) return <LoyaltyErrorPanel message={error} />;
  if (source === 'nectar') {
    return (
      <LoyaltyEmptyPanel
        title="No activity yet"
        sub="Points and XP movements will appear here after qualifying purchases."
      />
    );
  }
  return <LoyaltyErrorPanel message="NECTAR activity is temporarily unavailable." />;
}

function AccountDashboardInner() {
  const { data: session, status } = useSession();
  const { profile, orders, rewards, wallet, xpState, loyaltyError, isLoading, refreshData } =
    useAccount();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [loginOpen, setLoginOpen] = useState(false);

  const rawTab = searchParams.get('tab');
  const tab: TabKey = rawTab && (TABS as string[]).includes(rawTab) ? (rawTab as TabKey) : 'overview';

  const setTab = (key: TabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    if (key === 'overview') params.delete('tab');
    else params.set('tab', key);
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  if (status === 'loading' || (status === 'authenticated' && isLoading && !profile)) {
    return (
      <div className="acct-gate">
        <span className="acct-stat__label">Loading your account…</span>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <>
        <Gate onSignIn={() => setLoginOpen(true)} />
        <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
      </>
    );
  }

  const displayName = profile
    ? `${profile.firstName} ${profile.lastName}`.trim()
    : session.user.name || 'Member';
  const firstName = profile?.firstName || displayName.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const headMeta: Record<TabKey, string> = {
    overview: profile ? `Member since ${profile.memberSince}` : '',
    wallet: wallet ? formatPrice(wallet.balance) : 'NECTAR wallet',
    rewards: rewards ? `${formatNum(rewards.points)} pts` : 'NECTAR rewards',
    xp: xpState ? `${formatNum(xpState.totalXP ?? 0)} XP` : 'XP & tier',
    referrals: 'Invite friends',
    activity: 'Ledger activity',
    orders: 'Free shipping over ₹500 · 14-day returns',
    addresses: 'Add, edit, and set your default address',
    settings: '',
  };

  const headTitle: Record<TabKey, string> = {
    overview: `${greeting}, ${firstName}.`,
    wallet: 'My Wallet',
    rewards: 'My Rewards',
    xp: 'My XP & Tier',
    referrals: 'My Referrals',
    activity: 'My Activity',
    orders: 'Your Orders',
    addresses: 'Saved Addresses',
    settings: 'Account Settings',
  };

  return (
    <div className="acct">
      <aside className="acct-side">
        <div className="acct-side__head">
          <span className="acct-side__eyebrow">My Account</span>
          <div className="acct-side__title">{displayName}</div>
        </div>
        <nav className="acct-side__nav" aria-label="Account navigation">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`acct-side__link${tab === key ? ' active' : ''}`}
              onClick={() => setTab(key)}
              aria-current={tab === key ? 'page' : undefined}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="acct-side__foot">
          <span className="acct-side__dot" aria-hidden />
          <span>Signed in</span>
        </div>
      </aside>

      <div className="acct-main">
        <header className="acct-head">
          <div>
            <span className="acct-head__eyebrow">{NAV.find((n) => n.key === tab)?.label}</span>
            <h1 className="acct-head__title">{headTitle[tab]}</h1>
          </div>
          {headMeta[tab] && <span className="acct-head__meta">{headMeta[tab]}</span>}
        </header>

        {tab === 'overview' && profile && (
          <OverviewTab
            profile={profile}
            orders={orders}
            wallet={wallet}
            rewards={rewards}
            xpState={xpState}
            setTab={setTab}
          />
        )}
        {tab === 'overview' && !profile && (
          <div className="acct-empty">
            <span className="acct-empty__title">Couldn’t load profile</span>
            <span className="acct-empty__sub">Try refreshing the page.</span>
          </div>
        )}
        {tab === 'wallet' && (
          <WalletTab
            wallet={wallet}
            rewards={rewards}
            xpState={xpState}
            loyaltyError={loyaltyError}
            onRetry={() => void refreshData()}
          />
        )}
        {tab === 'rewards' && (
          <RewardsTab
            rewards={rewards}
            xpState={xpState}
            loyaltyError={loyaltyError}
            onRetry={() => void refreshData()}
          />
        )}
        {tab === 'xp' && (
          <XpTierTab
            xpState={xpState}
            loyaltyError={loyaltyError}
            onRetry={() => void refreshData()}
          />
        )}
        {tab === 'referrals' && <ReferralsTab />}
        {tab === 'activity' && <ActivityTab />}
        {tab === 'orders' && <OrdersTab orders={orders} />}
        {tab === 'addresses' && profile && <AddressesTab profile={profile} />}
        {tab === 'addresses' && !profile && (
          <div className="acct-empty">
            <span className="acct-empty__title">Addresses unavailable</span>
            <Link href="/account?tab=addresses" className="pill">
              Open address book
            </Link>
          </div>
        )}
        {tab === 'settings' && profile && <SettingsTab profile={profile} />}
        {tab === 'settings' && !profile && (
          <section className="acct-panel">
            <button type="button" className="pill pill--ghost" onClick={() => signOut({ callbackUrl: '/' })}>
              Sign out
            </button>
          </section>
        )}
      </div>
    </div>
  );
}

export default function AccountDashboard() {
  return (
    <Suspense
      fallback={
        <div className="acct-gate">
          <span className="acct-stat__label">Loading your account…</span>
        </div>
      }
    >
      <AccountDashboardInner />
    </Suspense>
  );
}
