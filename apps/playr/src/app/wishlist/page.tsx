'use client';

import Link from 'next/link';
import ProductCard from '@/components/bluorng/ProductCard';
import { useCart } from '@/components/bluorng/CartContext';

export default function WishlistPage() {
  const cart = useCart();
  const { wishlist, removeFromWishlist, addAllWishlistToCart, addItem } = cart;

  if (wishlist.length === 0) {
    return (
      <main className="listing">
        <div className="drawer__empty" style={{ paddingTop: 40 }}>
          <h2>Your wishlist is empty!</h2>
          <p>Save pieces from product cards.</p>
          <Link href="/collections/all-products" className="pill">
            Shop now
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="listing">
      <div className="listing__head">
        <h1 className="listing__title">My wishlist ({wishlist.length})</h1>
        <button type="button" className="pill" onClick={addAllWishlistToCart}>
          Add all to bag
        </button>
      </div>

      <div className="pgrid">
        {wishlist.map((product) => (
          <div key={product.handle} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <ProductCard product={product} gallery />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pill"
                style={{ flex: 1, textAlign: 'center' }}
                onClick={() => {
                  addItem(product, product.soldOut ? 'One Size' : 'M', 1);
                  cart.showToast('Added to bag!');
                }}
              >
                Add to bag
              </button>
              <button
                type="button"
                className="pill pill--ghost"
                onClick={() => removeFromWishlist(product.handle)}
                aria-label="Remove"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
