import Link from 'next/link';

export default function OtpPage() {
  return (
    <div className="lmodal-overlay" style={{ position: 'relative', minHeight: '80vh', background: 'transparent', backdropFilter: 'none' }}>
      <div className="lmodal">
        <span className="lmodal__eyebrow">Member access</span>
        <h1 className="lmodal__title">Reset by email</h1>
        <p className="lmodal__sub">
          Password reset uses a link sent to your email. A shared demo code is not accepted.
        </p>
        <p className="lmodal__foot">
          <Link href="/forgot-password">Send a reset link</Link>
        </p>
      </div>
    </div>
  );
}
