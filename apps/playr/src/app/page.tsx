import React from 'react';
import Hero from '@/components/bluorng/Hero';
import NewArrivalsSlider from '@/components/bluorng/NewArrivalsSlider';
import CategorySlider from '@/components/bluorng/CategorySlider';
import JerseyCustomizationSection from '@/components/bluorng/JerseyCustomizationSection';
import IPLCollabSection from '@/components/bluorng/IPLCollabSection';
import ShopBySportSection from '@/components/bluorng/ShopBySportSection';
import ProductCinemaVideoSection from '@/components/bluorng/ProductCinemaVideoSection';
import BestSellerProductsSection from '@/components/bluorng/BestSellerProductsSection';
import BestSellerCollectionsSection from '@/components/bluorng/BestSellerCollectionsSection';
import TestimonialsSection from '@/components/bluorng/TestimonialsSection';
import BrandVideoSection from '@/components/bluorng/BrandVideoSection';
import RecentlyVisited from '@/components/bluorng/RecentlyVisited';
import { getStorefrontCollection } from '@/lib/catalog';

export default async function HomePage() {
  const [newArrivals, bestSellers] = await Promise.all([
    getStorefrontCollection('new-in'),
    getStorefrontCollection('all-products'),
  ]);

  return (
    <div className="space-y-4 md:space-y-6">
      <Hero />
      <NewArrivalsSlider products={newArrivals.slice(0, 10)} />
      <CategorySlider />
      <JerseyCustomizationSection />
      <IPLCollabSection />
      <ShopBySportSection />
      <ProductCinemaVideoSection />
      <BestSellerProductsSection products={bestSellers.slice(0, 10)} />
      <BestSellerCollectionsSection />
      <TestimonialsSection />
      <BrandVideoSection />
      <RecentlyVisited />
    </div>
  );
}
