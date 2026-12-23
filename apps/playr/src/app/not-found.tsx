import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="listing" style={{ padding: '80px 24px', textAlign: 'center', minHeight: '60vh' }}>
      <p className="listing__kicker" style={{ letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: 12, color: 'var(--muted)' }}>
        404
      </p>
      <h1 className="listing__title" style={{ margin: '12px 0 16px' }}>Page not found</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 28, fontSize: 14 }}>
        That route does not exist on playR.
      </p>
      <Link href="/" className="drawer__checkout" style={{ display: 'inline-block', width: 'auto', padding: '14px 28px' }}>
        Back to playR
      </Link>
    </div>
  );
}
