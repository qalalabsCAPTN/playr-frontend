'use client';

const formatNum = (n: number) => n.toLocaleString('en-IN');

type Props = {
  balance: number;
  currency?: string;
  tierLabel?: string;
};

export function LoyaltyBalanceCard({ balance, currency = 'INR', tierLabel }: Props) {
  return (
    <section className="acct-panel">
      <span className="acct-stat__label">Wallet balance</span>
      <div className="acct-wallet__amount" style={{ fontSize: 44 }}>
        {currency === 'INR' ? '₹' : ''}
        {formatNum(balance)}
      </div>
      {tierLabel ? (
        <p className="acct-stat__sub" style={{ marginTop: 8 }}>
          {tierLabel} tier · NECTAR Core
        </p>
      ) : null}
    </section>
  );
}
