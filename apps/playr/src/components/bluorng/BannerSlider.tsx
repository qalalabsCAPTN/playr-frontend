'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { banners } from '@/lib/bluorng-data';

export default function BannerSlider() {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, []);

  const step = (dir: number) => setIdx((i) => (i + dir + banners.length) % banners.length);

  return (
    <section
      className="bslider"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        touchStartX.current = null;
        if (start !== null && end !== null && Math.abs(start - end) > 40) {
          step(start - end > 0 ? 1 : -1);
        }
      }}
    >
      {banners.map((b, i) => (
        <div key={b.title} className={`bslide ${i === idx ? 'active' : ''}`} style={{ background: b.bg }}>
          <img className="bslide__img" src={b.image} alt="" aria-hidden />
          <div className="bslide__content">
            <h2 className="bslide__title">{b.title}</h2>
            <Link href={b.href} className="bslide__cta">
              {b.cta}
            </Link>
          </div>
        </div>
      ))}

      <button className="bslider__arrow bslider__arrow--prev" onClick={() => step(-1)} aria-label="Previous banner">
        ←
      </button>
      <button className="bslider__arrow bslider__arrow--next" onClick={() => step(1)} aria-label="Next banner">
        →
      </button>

      <div className="bslider__dots">
        {banners.map((_, i) => (
          <button key={i} className={`bslider__dot ${i === idx ? 'active' : ''}`} onClick={() => setIdx(i)} aria-label={`Banner ${i + 1}`} />
        ))}
      </div>
    </section>
  );
}
