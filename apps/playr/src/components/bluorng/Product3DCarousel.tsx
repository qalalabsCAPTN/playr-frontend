'use client';

import { useEffect, useRef, useState, MouseEvent, type CSSProperties } from 'react';
import Link from 'next/link';
import { formatPrice, type BluorngProduct } from '@/lib/bluorng-data';

export default function Product3DCarousel({ products }: { products: BluorngProduct[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartCoords = useRef({ x: 0, y: 0 });
  const isSwiping = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartCoords.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      isSwiping.current = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isSwiping.current) return;
      const deltaX = Math.abs(e.touches[0].clientX - touchStartCoords.current.x);
      const deltaY = Math.abs(e.touches[0].clientY - touchStartCoords.current.y);
      if (deltaX > deltaY && deltaX > 10 && e.cancelable) e.preventDefault();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isSwiping.current) return;
      isSwiping.current = false;
      const deltaX = touchStartCoords.current.x - e.changedTouches[0].clientX;
      const deltaY = touchStartCoords.current.y - e.changedTouches[0].clientY;
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX > 0) setActiveIdx((prev) => (prev + 1) % products.length);
        else setActiveIdx((prev) => (prev - 1 + products.length) % products.length);
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [products.length]);

  if (!products || products.length === 0) return null;

  const handleCardClick = (e: MouseEvent, index: number, diff: number) => {
    if (diff !== 0) {
      e.preventDefault();
      e.stopPropagation();
      setActiveIdx(index);
    }
  };

  const getCardStyle = (index: number): CSSProperties => {
    let diff = index - activeIdx;
    const half = Math.floor(products.length / 2);
    if (diff > half) diff -= products.length;
    if (diff < -half) diff += products.length;
    const absDiff = Math.abs(diff);
    if (absDiff > 2) {
      return {
        opacity: 0,
        transform: `translateX(${diff > 0 ? 100 : -100}px) scale(0.5) translateZ(-200px) rotateY(${diff > 0 ? -45 : 45}deg)`,
        zIndex: 0,
        pointerEvents: 'none',
      };
    }
    return {
      transform: `translateX(${diff * 75}px) scale(${1 - absDiff * 0.14}) translateZ(${-absDiff * 80}px) rotateY(${-diff * 18}deg)`,
      zIndex: 10 - absDiff,
      opacity: 1 - absDiff * 0.35,
      pointerEvents: diff === 0 ? 'auto' : 'none',
    };
  };

  return (
    <div className="carousel3d">
      <div ref={containerRef} className="carousel3d__container">
        {products.map((p, index) => {
          let diff = index - activeIdx;
          const half = Math.floor(products.length / 2);
          if (diff > half) diff -= products.length;
          if (diff < -half) diff += products.length;
          const onSale = !!(p.compareAt && p.compareAt > p.price);
          const discountPct =
            onSale && p.compareAt
              ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100)
              : 0;
          const imageSrc = p.images?.[0] || '';
          return (
            <Link
              key={p.handle}
              href={`/products/${p.handle}`}
              className={`carousel3d__card ${diff === 0 ? 'carousel3d__card--active' : ''}`}
              style={getCardStyle(index)}
              onClick={(e) => handleCardClick(e, index, diff)}
            >
              <div className="carousel3d__media">
                {imageSrc && <img src={imageSrc} alt={p.title} className="carousel3d__image" />}
                {p.soldOut && <div className="carousel3d__badge carousel3d__badge--soldout">Sold out</div>}
                <div className="carousel3d__overlay">
                  <h3 className="carousel3d__title">{p.title}</h3>
                  <p className="carousel3d__price">
                    <span className="carousel3d__price--current">{formatPrice(p.price)}</span>
                    {onSale && p.compareAt && <span className="carousel3d__price--old">{formatPrice(p.compareAt)}</span>}
                    {onSale && discountPct > 0 && <span className="carousel3d__discount">{discountPct}% OFF</span>}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="carousel3d__dots">
        {products.map((_, i) => (
          <button key={i} className={`carousel3d__dot ${i === activeIdx ? 'active' : ''}`} onClick={() => setActiveIdx(i)} aria-label={`Slide ${i + 1}`} />
        ))}
      </div>
    </div>
  );
}
