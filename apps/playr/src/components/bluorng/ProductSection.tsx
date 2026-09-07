'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProductCard from './ProductCard';
import Reveal from './Reveal';
import Product3DCarousel from './Product3DCarousel';
import { BluorngProduct } from '@/lib/bluorng-data';

interface ProductSectionProps {
  title: string;
  products: BluorngProduct[];
  moreHref?: string;
  gallery?: boolean;
  grid?: boolean;
  flat?: boolean;
}

export default function ProductSection({ title, products, moreHref, gallery = true, grid = false, flat = false }: ProductSectionProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth <= 900);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const use3d = mounted && isMobile && (title === 'New Arrivals' || title === 'Latest drop');

  return (
    <section className={`panel ${flat ? 'panel--flat' : ''}`}>
      <div className="panel__head">
        <h2 className="panel__title">{title}</h2>
        {moreHref && (
          <Link href={moreHref} className={`pill ${flat ? 'pill--ghost' : ''}`}>
            Discover more
          </Link>
        )}
      </div>
      {use3d ? (
        <Product3DCarousel products={products} />
      ) : (
        <Reveal stagger className={grid ? 'pgrid' : 'prow'} as="div">
          {products.map((p) => (
            <ProductCard key={p.handle} product={p} gallery={gallery} />
          ))}
        </Reveal>
      )}
    </section>
  );
}
