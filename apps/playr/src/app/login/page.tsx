'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const res = await signIn('credentials', { redirect: false, email, password });
      if (res?.error) setError('Invalid email or password.');
      else {
        router.push('/');
        router.refresh();
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="lmodal-overlay" style={{ position: 'relative', minHeight: '80vh', background: 'transparent', backdropFilter: 'none' }}>
      <div className="lmodal">
        <span className="lmodal__eyebrow">Member access</span>
        <h1 className="lmodal__title">Sign in</h1>
        <p className="lmodal__sub">Sign in to bag, wishlist, rewards and checkout.</p>
        <form className="lmodal__form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" required placeholder="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="sr-only" htmlFor="login-password">Password</label>
          <input id="login-password" type="password" required placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="lmodal__error">{error}</p>}
          <button type="submit" className="lmodal__submit" disabled={isLoading}>
            {isLoading ? 'Please wait…' : 'Sign in'}
          </button>
        </form>
        <p className="lmodal__foot">
          <Link href="/forgot-password">Forgot password</Link>
          {' · '}
          <Link href="/register">Create account</Link>
        </p>
      </div>
    </div>
  );
}
