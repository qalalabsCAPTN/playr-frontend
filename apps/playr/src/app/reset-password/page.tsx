'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update password');
      } else {
        setSuccess('Password updated. Sign in with the new password.');
        setTimeout(() => router.push('/login'), 1200);
      }
    } catch {
      setError('Could not update password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="lmodal-overlay" style={{ position: 'relative', minHeight: '80vh', background: 'transparent', backdropFilter: 'none' }}>
      <div className="lmodal">
        <span className="lmodal__eyebrow">Member access</span>
        <h1 className="lmodal__title">New password</h1>
        <p className="lmodal__sub">Choose a password with at least 8 characters.</p>
        {!token && <p className="lmodal__error">This reset link is missing a token. Request a new one.</p>}
        <form className="lmodal__form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="reset-password">New password</label>
          <input
            id="reset-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={!token}
          />
          {error && <p className="lmodal__error">{error}</p>}
          {success && <p className="acct-panel__hint">{success}</p>}
          <button type="submit" className="lmodal__submit" disabled={isLoading || !token}>
            {isLoading ? 'Please wait' : 'Update password'}
          </button>
        </form>
        <p className="lmodal__foot">
          <Link href="/forgot-password">Request a new link</Link>
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="listing" style={{ padding: 48, textAlign: 'center' }}>Loading</div>}>
      <ResetForm />
    </Suspense>
  );
}
