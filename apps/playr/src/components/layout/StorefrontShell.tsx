'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { CartProvider } from '@/components/bluorng/CartContext';
import Header from '@/components/bluorng/Header';
import CartDrawer from '@/components/bluorng/CartDrawer';
import Footer from '@/components/bluorng/Footer';
import SmoothScroll from '@/components/layout/SmoothScroll';
import type { PlayrSiteChrome } from '@/lib/cms/playr-cms';

export function StorefrontShell({
  children,
  chrome,
  homeFields,
}: {
  children: React.ReactNode;
  chrome?: PlayrSiteChrome;
  homeFields?: Record<string, string>;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <CartProvider>
      <SmoothScroll />
      <Header cmsHeaderItems={chrome?.headerItems} cmsNavLabels={homeFields} />
      <div className="page-frame" />
      <main className="flex-1 relative z-[1]">{children}</main>
      <CartDrawer />
      <Footer cmsFooterItems={chrome?.footerItems} cmsBrand={chrome?.brand} />
    </CartProvider>
  );
}
