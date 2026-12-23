'use client';

import React, { useEffect, useState, MouseEvent } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (tab === 'register') {
        const parts = name.trim().split(/\s+/);
        const firstName = parts[0] || 'playR';
        const lastName = parts.slice(1).join(' ') || 'Member';
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firstName, lastName, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Signup failed. Please try again.');
          return;
        }
      }

      const auth = await signIn('credentials', {
        redirect: false,
        email,
        password,
      });

      if (auth?.error) {
        setError(tab === 'register'
          ? 'Account created, but sign-in failed. Try /login.'
          : 'Invalid email or password.');
        return;
      }

      onClose();
      router.push('/account');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="lmodal-overlay" onClick={onClose}>
      <div className="lmodal" onClick={(e: MouseEvent) => e.stopPropagation()}>
        <button className="lmodal__close" onClick={onClose} aria-label="Close modal">&times;</button>
        <span className="lmodal__eyebrow">Member access</span>
        <h2 className="lmodal__title">{tab === 'login' ? 'Sign in' : 'Create account'}</h2>
        <p className="lmodal__sub">
          {tab === 'login' ? 'Sign in to bag, wishlist, rewards and checkout.' : 'Create an account to shop and earn XP.'}
        </p>

        <div className="lmodal__tabs">
          <button type="button" className={`lmodal__tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setError(''); }}>
            Sign in
          </button>
          <button type="button" className={`lmodal__tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); setError(''); }}>
            Create account
          </button>
        </div>

        <form className="lmodal__form" onSubmit={handleSubmit}>
          {tab === 'register' && (
            <>
              <label className="sr-only" htmlFor="modal-name">Full name</label>
              <input id="modal-name" type="text" required placeholder="Full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </>
          )}
          <label className="sr-only" htmlFor="modal-email">Email address</label>
          <input id="modal-email" type="email" required placeholder="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="sr-only" htmlFor="modal-password">Password</label>
          <input id="modal-password" type="password" required placeholder="Password" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="lmodal__error">{error}</p>}
          <button type="submit" className="lmodal__submit" disabled={isLoading}>
            {isLoading ? 'Please wait…' : tab === 'login' ? 'Sign in' : 'Continue'}
          </button>
        </form>

        <p className="lmodal__foot">
          Full pages: <a href="/login">Login</a> · <a href="/register">Register</a>
        </p>
      </div>
    </div>
  );
}
