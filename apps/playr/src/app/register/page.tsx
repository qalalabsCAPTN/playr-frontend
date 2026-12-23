'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Signup failed. Please try again.');
      } else {
        setSuccess('Registration successful! Redirecting to login...');
        setTimeout(() => {
          router.push('/login');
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
        <span className="lmodal__eyebrow">Join playR</span>
        <h1 className="lmodal__title">Create account</h1>
        <p className="lmodal__sub">Sign up to bag, wishlist, rewards and checkout.</p>
        <form className="lmodal__form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="reg-first">First name</label>
          <input id="reg-first" type="text" required placeholder="First name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <label className="sr-only" htmlFor="reg-last">Last name</label>
          <input id="reg-last" type="text" required placeholder="Last name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          <label className="sr-only" htmlFor="reg-email">Email address</label>
          <input id="reg-email" type="email" required placeholder="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="sr-only" htmlFor="reg-phone">Phone</label>
          <input id="reg-phone" type="tel" placeholder="Phone" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label className="sr-only" htmlFor="reg-password">Password</label>
          <input id="reg-password" type="password" required placeholder="Password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <label className="sr-only" htmlFor="reg-confirm">Confirm password</label>
          <input id="reg-confirm" type="password" required placeholder="Confirm password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          {error && <p className="lmodal__error">{error}</p>}
          {success && <p style={{ fontSize: 12, color: 'var(--fg)' }}>{success}</p>}
          <button type="submit" className="lmodal__submit" disabled={isLoading}>
            {isLoading ? 'Please wait…' : 'Create account'}
          </button>
        </form>
        <p className="lmodal__foot">
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
