'use client';

export function LoyaltyLoadingPanel() {
  return (
    <div className="acct-empty">
      <span className="acct-empty__title">Loading loyalty…</span>
      <span className="acct-empty__sub">Fetching balances from NECTAR.</span>
    </div>
  );
}

export function LoyaltyErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="acct-empty">
      <span className="acct-empty__title">Loyalty unavailable</span>
      <span className="acct-empty__sub">{message}</span>
      {onRetry ? (
        <button type="button" className="pill" style={{ marginTop: 12 }} onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function LoyaltyEmptyPanel({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="acct-empty">
      <span className="acct-empty__title">{title}</span>
      <span className="acct-empty__sub">{sub}</span>
    </div>
  );
}
