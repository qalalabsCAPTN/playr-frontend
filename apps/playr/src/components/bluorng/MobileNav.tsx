'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from './CartContext';

const Icon = {
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  bag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M5 8h14l-1.2 12.2a1.8 1.8 0 0 1-1.8 1.8H8a1.8 1.8 0 0 1-1.8-1.8L5 8Z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
  ),
};

export default function MobileNav({
  onSearch,
  onStoryOpen,
  onAccount,
}: {
  onSearch: () => void;
  onStoryOpen: () => void;
  onAccount: () => void;
}) {
  const cart = useCart();
  const { data: session } = useSession();
  const router = useRouter();

  return (
    <nav className="mobilenav" aria-label="Primary">
      <button className="mobilenav__item mobilenav__item--story" aria-label="Stories" onClick={onStoryOpen}>
        <span className="mobilenav__story-ring">
          <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/Artboard6.png?v=1782909214" alt="Stories" />
        </span>
      </button>
      <button
        className="mobilenav__item"
        aria-label="Account"
        onClick={() => (session?.user ? router.push('/account') : onAccount())}
      >
        {Icon.user}
      </button>
      <Link href="/collections/seattle-orcas" className="mobilenav__item" aria-label="Stores">
        {Icon.pin}
      </Link>
      <button className="mobilenav__item" aria-label="Search" onClick={onSearch}>
        {Icon.search}
      </button>
      <button className="mobilenav__item mobilenav__item--bag" aria-label={cart.count === 1 ? 'Bag, 1 item' : cart.count > 1 ? `Bag, ${cart.count} items` : 'Bag'} onClick={() => cart.setOpen(true)}>
        <span className="mobilenav__ring">{Icon.bag}</span>
        {cart.count > 0 && <span className="mobilenav__count">{cart.count}</span>}
      </button>
    </nav>
  );
}
