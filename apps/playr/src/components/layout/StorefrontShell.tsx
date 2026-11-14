'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { CartProvider } from '@/components/bluorng/CartContext';
import Header from '@/components/bluorng/Header';
import CartDrawer from '@/components/bluorng/CartDrawer';
import Footer from '@/components/bluorng/Footer';
import SmoothScroll from '@/components/layout/SmoothScroll';
import StarsBackground from '@/components/bluorng/StarsBackground';
import { PlayrContentProvider } from '@/components/content/PlayrContentProvider';

export function StorefrontShell({
  children,
  fields,
}: {
  children: React.ReactNode;
  fields?: Record<string, string>;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <PlayrContentProvider fields={fields}>
      <CartProvider>
        <SmoothScroll />
        <StarsBackground />
        <Header />
        <div className="page-frame" />
        <main className="flex-1 relative z-[1]">{children}</main>
        <CartDrawer />
        <Footer />
      </CartProvider>
    </PlayrContentProvider>
  );
}
