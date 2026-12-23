'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCart } from './CartContext';
import StoryViewer from './StoryViewer';
import LoginModal from '@/components/auth/LoginModal';
import MobileNav from './MobileNav';
import { stories, products } from '@/lib/bluorng-data';
import type { PlayrNavLink } from '@/lib/cms/playr-cms';

const Icon = {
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
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </svg>
  ),
  bookmark: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M6 3.5A1.5 1.5 0 0 1 7.5 2h9A1.5 1.5 0 0 1 18 3.5V22l-6-4-6 4V3.5Z" />
    </svg>
  ),
  bag: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M5 8h14l-1.2 12.2a1.8 1.8 0 0 1-1.8 1.8H8a1.8 1.8 0 0 1-1.8-1.8L5 8Z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 8h16M4 16h16" />
    </svg>
  ),
};

const brands = [
  { label: 'playR', href: '/collections/shopify' },
  { label: 'playR x Chennai Super Kings', href: '/collections/csk' },
  { label: 'playR x Sunrisers Hyderabad', href: '/collections/srh' },
  { label: 'playR x UP Yoddhas', href: '/collections/up-yoddhas' },
  { label: 'playR x Lucknow Super Giants', href: '/collections/lsg' },
  { label: 'playR X Seattle Orcas', href: '/collections/seattle-orcas' },
];

function MegaCorners() {
  return (
    <div className="mega__corners" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="mega__corner mega__corner--left">
        <path d="M 0 0 L 24 0 A 24 24 0 0 0 0 24 Z" fill="var(--panel)" />
      </svg>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="mega__corner mega__corner--right">
        <path d="M 24 0 L 0 0 A 24 24 0 0 1 24 24 Z" fill="var(--panel)" />
      </svg>
    </div>
  );
}

export default function Header({
  cmsHeaderItems = [],
  cmsNavLabels = {},
}: {
  cmsHeaderItems?: PlayrNavLink[];
  cmsNavLabels?: Record<string, string>;
} = {}) {
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState('default');
  const cart = useCart();
  const pathname = usePathname();
  const { data: session } = useSession();
  const router = useRouter();

  const onAccount = () => {
    if (session?.user) router.push('/account');
    else setLoginOpen(true);
  };

  useEffect(() => {
    const saved = localStorage.getItem('playr-theme') || 'default';
    setTheme(saved === 'dark' ? 'dark' : 'default');
  }, []);

  useEffect(() => {
    if (theme === 'dark') document.body.classList.add('theme-dark');
    else document.body.classList.remove('theme-dark');
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'default' ? 'dark' : 'default';
    setTheme(next);
    localStorage.setItem('playr-theme', next);
  };

  const filteredProducts = products.filter((p) =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.type && p.type.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const solid = true;

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 60);
      if (y <= 80 || categoriesOpen || megaOpen || brandsOpen || searchOpen) {
        setNavHidden(false);
      } else if (y > lastY + 6) {
        setNavHidden(true);
      } else if (y < lastY - 6) {
        setNavHidden(false);
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, categoriesOpen, megaOpen, brandsOpen, searchOpen]);

  useEffect(() => {
    document.body.classList.toggle('hdr-solid', solid);
  }, [solid]);

  const closeAllMenus = () => {
    setCategoriesOpen(false);
    setMegaOpen(false);
    setBrandsOpen(false);
  };

  return (
    <>
      <header
        className={`header ${solid ? 'header--solid' : ''} ${navHidden ? 'header--hidden' : ''}`}
        onMouseLeave={() => {
          if (typeof window !== 'undefined' && window.innerWidth > 900) {
            closeAllMenus();
          }
        }}
      >
        <div className="header__announcement" aria-label="Promotions">
          <div className="header__announcement-track">
            <span>NEW SEASON DROP · FREE SHIPPING ON ORDERS ABOVE ₹999 · EASY 7-DAY RETURNS</span>
            <span aria-hidden="true">NEW SEASON DROP · FREE SHIPPING ON ORDERS ABOVE ₹999 · EASY 7-DAY RETURNS</span>
            <span aria-hidden="true">NEW SEASON DROP · FREE SHIPPING ON ORDERS ABOVE ₹999 · EASY 7-DAY RETURNS</span>
            <span aria-hidden="true">NEW SEASON DROP · FREE SHIPPING ON ORDERS ABOVE ₹999 · EASY 7-DAY RETURNS</span>
          </div>
        </div>
        <div className="header__inner">
          <nav className="header__nav header__nav--desktop">
            <Link href="/collections/new-in" className="header__link">
              New Arrivals
            </Link>
            <Link href="/collections/men" className="header__link">
              Men
            </Link>
            <Link href="/collections/women" className="header__link">
              Women
            </Link>
            <button
              className={`header__link ${megaOpen ? 'active' : ''}`}
              onMouseEnter={() => { setMegaOpen(true); setCategoriesOpen(false); setBrandsOpen(false); }}
              onClick={() => { setMegaOpen((v) => !v); setCategoriesOpen(false); setBrandsOpen(false); }}
              aria-expanded={megaOpen}
            >
              {cmsNavLabels['home.nav.collections'] || 'Collections'}
            </button>
            <button
              className={`header__link ${brandsOpen ? 'active' : ''}`}
              onMouseEnter={() => { setBrandsOpen(true); setCategoriesOpen(false); setMegaOpen(false); }}
              onClick={() => { setBrandsOpen((v) => !v); setCategoriesOpen(false); setMegaOpen(false); }}
              aria-expanded={brandsOpen}
            >
              {cmsNavLabels['home.nav.brands'] || 'Brands'}
            </button>
            <Link href="/b2b" className="header__link">
              {cmsNavLabels['home.nav.b2b'] || 'B2B'}
            </Link>
            {cmsHeaderItems.slice(0, 3).map((item) => (
              <Link key={`${item.href}-${item.label}`} href={item.href || '/'} className="header__link">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header__logo">
            <button
              className={`header__pill-plus ${megaOpen || categoriesOpen || brandsOpen ? 'active' : ''}`}
              onClick={() => setMegaOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={megaOpen || categoriesOpen || brandsOpen}
            >
              +
            </button>
            <Link href="/" className="header__pill-link" aria-label="playR home">
              <img src="/logo.png" alt="playR" />
            </Link>
          </div>

          <div className="header__right">
            <div
              className="theme-toggle"
              onClick={toggleTheme}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleTheme();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={theme === 'default' ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              <div className="theme-toggle__thumb">
                {theme === 'default' ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '10px', height: '10px', display: 'block' }}>
                    <path d="M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0-7a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1zm0 16a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1zM5.64 4.22a1 1 0 0 1 0 1.42l-1.42 1.41a1 1 0 0 1-1.41-1.41l1.41-1.42a1 1 0 0 1 1.42 0zm14.14 14.14a1 1 0 0 1 0 1.42l-1.42 1.41a1 1 0 0 1-1.41-1.41l1.41-1.42a1 1 0 0 1 1.42 0zM3 11a1 1 0 1 1 0 2H1a1 1 0 1 1 0-2h2zm18 0a1 1 0 1 1 0 2h-2a1 1 0 1 1 0-2h2zm-12.76 4.76a1 1 0 0 1 0 1.42l-1.42 1.41a1 1 0 0 1-1.41-1.41l1.41-1.42a1 1 0 0 1 1.42 0zm14.14-14.14a1 1 0 0 1 0 1.42l-1.42 1.41a1 1 0 0 1-1.41-1.41l1.41-1.42a1 1 0 0 1 1.42 0z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '10px', height: '10px', display: 'block' }}>
                    <path d="M12.3 22h-.1c-5.5 0-10-4.5-10-10 0-4.8 3.5-8.9 8.2-9.8.6-.1 1.2.3 1.3.9.1.6-.2 1.2-.8 1.4-3.5 1.1-5.7 4.5-5.7 8.1 0 4.4 3.6 8 8 8 3.6 0 7-2.2 8.1-5.7.2-.6.8-.9 1.4-.8.6.1 1 .7.9 1.3-.9 4.7-5 8.2-9.8 8.2z" />
                  </svg>
                )}
              </div>
            </div>

            <button className="iconbtn iconbtn--story hide-mobile" onClick={() => setStoryOpen(true)} aria-label="Stories">
              <img src={stories[0].image} alt="" />
            </button>
            <Link href="/collections/seattle-orcas" className="iconbtn hide-mobile" aria-label="Stores">
              {Icon.pin}
            </Link>
            <button
              className={`iconbtn hide-mobile ${searchOpen ? 'active' : ''}`}
              onClick={() => {
                setSearchOpen((v) => !v);
                closeAllMenus();
                setSearchQuery('');
              }}
              aria-label="Search"
            >
              {Icon.search}
            </button>
            <button className="iconbtn hide-mobile" aria-label="Account" onClick={onAccount}>
              {Icon.user}
            </button>
            <Link href="/wishlist" className="iconbtn" aria-label={cart.wishlistCount > 0 ? `Wishlist, ${cart.wishlistCount} saved` : 'Wishlist'}>
              {Icon.bookmark}
              {cart.wishlistCount > 0 && <span className="iconbtn__count">{cart.wishlistCount}</span>}
            </Link>
            <button className="iconbtn" onClick={() => cart.setOpen(true)} aria-label={cart.count === 1 ? 'Bag, 1 item' : cart.count > 1 ? `Bag, ${cart.count} items` : 'Bag'}>
              {Icon.bag}
              {cart.count > 0 && <span className="iconbtn__count">{cart.count}</span>}
            </button>
            <button className="iconbtn iconbtn--menu hide-mobile" onClick={() => setMegaOpen((v) => !v)} aria-label="Menu">
              {Icon.menu}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="header__search-bar">
            <div className="header__search-input-wrap">
              <input
                type="search"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products"
                autoFocus
              />
              <span className="header__search-icon-inside">{Icon.search}</span>
            </div>
            <button type="button" className="header__search-close" aria-label="Close search" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}>
              &times;
            </button>
          </div>
        )}

        {searchOpen && (
          <div className="header__search-dropdown">
            {searchQuery.trim() === '' ? (
              <div className="header__search-results-inner">
                <div className="header__search-title">Collections</div>
                <div className="header__search-list">
                  <Link href="/collections/new-in" className="header__search-item" onClick={() => setSearchOpen(false)}>
                    <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/PST-133-COM-46.jpg?v=1784293374" alt="New Arrivals" />
                    <span>New Arrivals</span>
                  </Link>
                  <Link href="/collections/jersey" className="header__search-item" onClick={() => setSearchOpen(false)}>
                    <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/main__1_755c1c44-1010-434d-9796-8c0b96501998.jpg?v=1774446124" alt="Official Jerseys" />
                    <span>Official Jerseys</span>
                  </Link>
                  <Link href="/collections/equipments" className="header__search-item" onClick={() => setSearchOpen(false)}>
                    <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/main_f9c71c48-7305-4f1e-8e36-ff32bf4cd0ea.jpg?v=1771049702" alt="Equipment" />
                    <span>Equipment</span>
                  </Link>
                  <Link href="/collections/accessories" className="header__search-item" onClick={() => setSearchOpen(false)}>
                    <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/Artboard1_db8669c2-f8f1-4854-99a3-3b6342fbe6d7.jpg?v=1782909214" alt="Caps and Accessories" />
                    <span>Caps &amp; Accessories</span>
                  </Link>
                  <Link href="/collections/all-products" className="header__search-item" onClick={() => setSearchOpen(false)}>
                    <img src="https://cdn.shopify.com/s/files/1/0679/5939/0427/files/PRSO26-MJHS_-_Match_Jersey_half-1.jpg?v=1781775513" alt="All Products" />
                    <span>All Products</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="header__search-results-inner">
                <div className="header__search-title">Products</div>
                <div className="header__search-list">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.slice(0, 5).map((p) => (
                      <Link key={p.handle} href={`/products/${p.handle}`} className="header__search-item" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}>
                        <img src={p.images[0]} alt={p.title} loading="lazy" />
                        <div className="header__search-item-info">
                          <span className="header__search-item-title">{p.title}</span>
                          <span className="header__search-item-price">Rs. {p.price}</span>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="header__search-no-results">No products found matching &quot;{searchQuery}&quot;</div>
                  )}
                  <Link
                    href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                    className="header__search-item"
                    onClick={() => setSearchOpen(false)}
                  >
                    <span>View all results</span>
                  </Link>
                </div>
              </div>
            )}
            <div className="search__corners" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="search__corner search__corner--left">
                <path d="M 0 0 L 24 0 A 24 24 0 0 0 0 24 Z" fill="var(--panel)" />
              </svg>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="search__corner search__corner--right">
                <path d="M 24 0 L 0 0 A 24 24 0 0 1 24 24 Z" fill="var(--panel)" />
              </svg>
            </div>
          </div>
        )}

        <div
          className={`mega ${categoriesOpen ? 'open' : ''}`}
          onMouseEnter={() => setCategoriesOpen(true)}
          onMouseLeave={() => setCategoriesOpen(false)}
        >
          <div>
            <h4>Categories</h4>
            <Link href="/collections/topwear" onClick={() => setCategoriesOpen(false)}>Apparel</Link>
            <Link href="/collections/equipments" onClick={() => setCategoriesOpen(false)}>Equipment</Link>
            <Link href="/collections/accessories" onClick={() => setCategoriesOpen(false)}>Accessories</Link>
            <Link href="/collections/men" onClick={() => setCategoriesOpen(false)}>Men</Link>
            <Link href="/collections/women" onClick={() => setCategoriesOpen(false)}>Women</Link>
            <Link href="/collections/kids" onClick={() => setCategoriesOpen(false)}>Kids</Link>
          </div>
          <MegaCorners />
        </div>

        <div
          className={`mega ${megaOpen ? 'open' : ''}`}
          onMouseEnter={() => setMegaOpen(true)}
          onMouseLeave={() => setMegaOpen(false)}
        >
          <div>
            <h4>Apparel</h4>
            <Link href="/collections/new-in" onClick={() => setMegaOpen(false)}>New Arrivals</Link>
            <Link href="/collections/topwear" onClick={() => setMegaOpen(false)}>Top Wear</Link>
            <Link href="/collections/bottomwear" onClick={() => setMegaOpen(false)}>Bottom Wear</Link>
            <Link href="/collections/polos" onClick={() => setMegaOpen(false)}>Polos</Link>
            <Link href="/collections/t-shirt" onClick={() => setMegaOpen(false)}>Training Tees</Link>
            <Link href="/collections/swimming" onClick={() => setMegaOpen(false)}>Swimwear</Link>
          </div>
          <div>
            <h4>Equipment &amp; Gear</h4>
            <Link href="/collections/equipments" onClick={() => setMegaOpen(false)}>Equipment</Link>
            <Link href="/collections/pickleball" onClick={() => setMegaOpen(false)}>Pickleball</Link>
            <Link href="/collections/gym" onClick={() => setMegaOpen(false)}>Resistance &amp; Gym</Link>
            <Link href="/collections/cricket" onClick={() => setMegaOpen(false)}>Cricket Gear</Link>
            <Link href="/collections/training" onClick={() => setMegaOpen(false)}>Training</Link>
          </div>
          <div>
            <h4>Accessories</h4>
            <Link href="/collections/accessories" onClick={() => setMegaOpen(false)}>Caps &amp; Accessories</Link>
            <Link href="/collections/headwear" onClick={() => setMegaOpen(false)}>Headwear</Link>
            <Link href="/collections/sock" onClick={() => setMegaOpen(false)}>Socks</Link>
          </div>
          <div>
            <h4>Gender</h4>
            <Link href="/collections/men" onClick={() => setMegaOpen(false)}>Men</Link>
            <Link href="/collections/women" onClick={() => setMegaOpen(false)}>Women</Link>
            <Link href="/collections/kids" onClick={() => setMegaOpen(false)}>Kids</Link>
          </div>
          <div>
            <h4>Brands &amp; Teams</h4>
            {brands.map((b) => (
              <Link key={b.label} href={b.href} onClick={() => setMegaOpen(false)}>{b.label}</Link>
            ))}
          </div>
          <div>
            <h4>Explore</h4>
            <Link href="/collections/all-products" onClick={() => setMegaOpen(false)}>All Products</Link>
            <Link href="/about" onClick={() => setMegaOpen(false)}>Our Story</Link>
            <Link href="/account?tab=rewards" onClick={() => setMegaOpen(false)}>Earn Rewards</Link>
          </div>
          <MegaCorners />
        </div>

        <div
          className={`mega ${brandsOpen ? 'open' : ''}`}
          onMouseEnter={() => setBrandsOpen(true)}
          onMouseLeave={() => setBrandsOpen(false)}
        >
          <div>
            <h4>Official Brands &amp; Partnerships</h4>
            {brands.map((b) => (
              <Link key={b.label} href={b.href} onClick={() => setBrandsOpen(false)}>
                {b.label}
              </Link>
            ))}
          </div>
          <MegaCorners />
        </div>

        <div className="header__corners" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="header__corner header__corner--left">
            <path d="M 0 0 L 24 0 A 24 24 0 0 0 0 24 Z" fill="var(--panel)" />
          </svg>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="header__corner header__corner--right">
            <path d="M 24 0 L 0 0 A 24 24 0 0 1 24 24 Z" fill="var(--panel)" />
          </svg>
        </div>
      </header>

      {storyOpen && <StoryViewer onClose={() => setStoryOpen(false)} />}
      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
      <MobileNav
        onSearch={() => {
          setSearchOpen((v) => !v);
          setMegaOpen(false);
          setSearchQuery('');
        }}
        onStoryOpen={() => setStoryOpen(true)}
        onAccount={onAccount}
      />
    </>
  );
}
