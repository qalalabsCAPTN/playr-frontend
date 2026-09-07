'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to process request.');
      } else {
        setSuccess('OTP generated. Redirecting…');
        setTimeout(() => {
          router.push(`/otp?email=${encodeURIComponent(email)}`);
        }, 1500);
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="lmodal-overlay"
      style={{ position: 'relative', minHeight: '80vh', background: 'transparent', backdropFilter: 'none' }}
    >
      <div className="lmodal">
        <span className="lmodal__eyebrow">Member access</span>
        <h1 className="lmodal__title">Reset password</h1>
        <p className="lmodal__sub">Enter your email to request a verification OTP.</p>
        <form className="lmodal__form" onSubmit={handleSubmit}>
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <p className="lmodal__error">{error}</p>}
          {success && <p className="acct-panel__hint">{success}</p>}
          <button type="submit" className="lmodal__submit" disabled={isLoading}>
            {isLoading ? 'Please wait…' : 'Get OTP code'}
          </button>
        </form>
        <p className="lmodal__foot">
          Remember your password? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
