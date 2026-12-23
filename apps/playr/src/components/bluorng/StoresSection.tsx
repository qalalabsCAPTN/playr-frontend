'use client';

import { useRef, useState } from 'react';
import Reveal from './Reveal';
import { stores } from '@/lib/bluorng-data';

export default function StoresSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const stepWidth = first ? first.offsetWidth + 12 : el.clientWidth * 0.85;
    if (stepWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / stepWidth);
    setActive(Math.max(0, Math.min(stores.length - 1, idx)));
  };

  const scrollTo = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = el.children[index] as HTMLElement | undefined;
    if (target) {
      el.scrollTo({ left: target.offsetLeft - 14, behavior: 'smooth' });
      setActive(index);
    }
  };

  return (
    <section className="section">
      <Reveal className="section__head" as="div">
        <h2 className="section__title">Find playR across India</h2>
      </Reveal>
      <div
        ref={trackRef}
        className="stores"
        onScroll={handleScroll}
      >
        {stores.map((s) => (
          <div key={s.city} className="store">
            <img src={s.image} alt={s.city} loading="lazy" />
            <span className="store__open">Open now</span>
            <div className="store__meta">
              <h3 className="store__city">{s.city}</h3>
              <p className="store__addr">
                {s.address}
                <br />
                {s.phone}
              </p>
              <a href={s.map} target="_blank" rel="noreferrer">
                Get direction
              </a>
            </div>
          </div>
        ))}
      </div>
      <div className="stores__dots" aria-label="Store slides">
        {stores.map((s, i) => (
          <button
            key={s.city}
            type="button"
            className={`stores__dot ${i === active ? 'active' : ''}`}
            onClick={() => scrollTo(i)}
            aria-label={`View ${s.city} store`}
          />
        ))}
      </div>
    </section>
  );
}
