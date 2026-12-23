'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from './CartContext';
import { products, formatPrice } from '@/lib/bluorng-data';

export default function CartDrawer() {
  const router = useRouter();
  const cart = useCart();
  const suggestions = products.slice(0, 6);

  return (
    <>
      <div
        className={`scrim ${cart.open ? 'open' : ''}`}
        onClick={() => cart.setOpen(false)}
        hidden={!cart.open}
        aria-hidden={!cart.open}
      />
      <aside
        className={`drawer ${cart.open ? 'open' : ''}`}
        aria-hidden={!cart.open}
        aria-label="Bag"
        {...(!cart.open ? { inert: true } : {})}
      >
        <div className="drawer__head">
          <h3>Your bag ({cart.count})</h3>
          <button onClick={() => cart.setOpen(false)} aria-label="Close cart" style={{ fontSize: 22 }}>
            ×
          </button>
        </div>

        <div className="drawer__body">
          {cart.items.length === 0 ? (
            <div className="drawer__empty">
              <h2>Your bag is empty</h2>
              <p>Let&apos;s get started</p>
              <Link href="/collections/all-products" className="pill" onClick={() => cart.setOpen(false)}>
                Shop now
              </Link>
              <div className="drawer__suggest">
                <h4>Products you may like</h4>
                <div className="drawer__suggest-track">
                  {suggestions.map((p) => (
                    <Link key={p.handle} href={`/products/${p.handle}`} onClick={() => cart.setOpen(false)}>
                      <img src={p.images[0]} alt={p.title} />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            cart.items.map((line) => (
              <div key={line.key} className="cartline">
                <img src={line.product.images[0]} alt={line.product.title} />
                <div className="cartline__info">
                  <div className="cartline__title">{line.product.title}</div>
                  <div className="cartline__meta">
                    Size: {line.size} · {formatPrice(line.product.price)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div className="qty">
                      <button type="button" aria-label={`Decrease ${line.product.title}`} onClick={() => cart.updateQty(line.key, -1)}>−</button>
                      <span>{line.qty}</span>
                      <button type="button" aria-label={`Increase ${line.product.title}`} onClick={() => cart.updateQty(line.key, 1)}>+</button>
                    </div>
                    <button className="cartline__remove" onClick={() => cart.removeItem(line.key)}>
                      Remove
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{formatPrice(line.product.price * line.qty)}</div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="drawer__foot">
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: 10 }}>
              {cart.total >= 999
                ? 'Unlocked: Free pan-India shipping'
                : `Add ${formatPrice(999 - cart.total)} more for free shipping`}
            </div>
            <div className="drawer__total">
              <span>Estimated total</span>
              <span>{formatPrice(cart.total)}</span>
            </div>
            <p className="drawer__note">
              Taxes included. Earn NECTAR points on checkout · <Link href="/account?tab=rewards" onClick={() => cart.setOpen(false)} style={{ textDecoration: 'underline' }}>NECTAR Wallet</Link>
            </p>
            <button className="drawer__checkout" onClick={() => { cart.setOpen(false); router.push('/checkout'); }}>
              Check out
            </button>
          </div>
        )}
      </aside>
      <div className={`toast ${cart.toast ? 'show' : ''}`}>{cart.toast}</div>
    </>
  );
}
