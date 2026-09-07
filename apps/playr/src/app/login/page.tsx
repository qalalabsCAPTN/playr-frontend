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
        router.push('/account');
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
        <h1 className="lmodal__title">Welcome back</h1>
        <p className="lmodal__sub">Sign in to bag, wishlist, rewards and checkout.</p>
        <form className="lmodal__form" onSubmit={handleSubmit}>
          <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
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
