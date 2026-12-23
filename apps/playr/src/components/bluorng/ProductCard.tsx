'use client';

import { useState, MouseEvent } from 'react';
import Link from 'next/link';
import { useCart } from './CartContext';
import { formatPrice, BluorngProduct } from '@/lib/bluorng-data';

function BookmarkIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 18 22" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6">
      <path d="M2 2.5A1.5 1.5 0 0 1 3.5 1h11A1.5 1.5 0 0 1 16 2.5V20l-7-4.5L2 20V2.5Z" />
    </svg>
  );
}

interface ProductCardProps {
  product: BluorngProduct;
  gallery?: boolean;
}

export default function ProductCard({ product, gallery = true }: ProductCardProps) {
  const [idx, setIdx] = useState(0);
  const cart = useCart();
  const saved = cart.isInWishlist(product.handle);
  const onSale = Boolean(product.compareAt && product.compareAt > product.price);
  const discountPct =
    onSale && product.compareAt
      ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
      : 0;
  const imgs = gallery ? product.images : product.images.slice(0, 1);

  const step = (e: MouseEvent<HTMLButtonElement>, dir: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((i) => (i + dir + imgs.length) % imgs.length);
  };

  const quickAdd = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.soldOut) {
      cart.showToast('This product is sold out');
      return;
    }
    cart.addItem(product, 'One Size');
  };

  const toggleSave = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    cart.toggleWishlist(product);
  };

  return (
    <Link
      href={`/products/${product.handle}`}
      className="card"
      aria-label={`${product.title}, ${formatPrice(product.price)}${product.soldOut ? ', sold out' : onSale ? ', sale' : ''}`}
    >
      <div className="card__media">
        {imgs.map((src, i) => (
          <img key={src} src={src} alt={product.title} loading="lazy" className={i === idx ? 'active' : ''} />
        ))}

        <button className="card__wish" onClick={toggleSave} aria-label="Save to wishlist">
          <BookmarkIcon filled={saved} />
        </button>

        {product.soldOut && <span className="card__badge">Sold out</span>}

        {gallery && imgs.length > 1 && (
          <>
            <button className="card__nav card__nav--prev" onClick={(e) => step(e, -1)} aria-label="Previous image">
              ←
            </button>
            <button className="card__nav card__nav--next" onClick={(e) => step(e, 1)} aria-label="Next image">
              →
            </button>
            <div className="card__dots">
              {imgs.map((_, i) => (
                <span key={i} className={`card__dot ${i === idx ? 'active' : ''}`} />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card__info">
        <div className="card__meta">
          <h3 className="card__title">{product.title}</h3>
          <div className="card__price">
            <span className="card__price-now">{formatPrice(product.price)}</span>
            {onSale && product.compareAt && <s>{formatPrice(product.compareAt)}</s>}
            {onSale && discountPct > 0 && (
              <span className="card__discount">{discountPct}% OFF</span>
            )}
          </div>
        </div>
        <button type="button" className="card__add" onClick={quickAdd} aria-label="Quick add">
          +
        </button>
      </div>
    </Link>
  );
}
