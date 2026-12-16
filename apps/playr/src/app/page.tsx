import React from 'react';
import type { Metadata } from 'next';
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
import { getPlayrCmsPage, isPlayrPreviewRequest } from '@/lib/cms/playr-cms';
import {
  CategoryTiles,
  JerseyBanner,
  CollabMarquee,
  XPProgram,
  DefyLimits,
  BrandStory,
  Newsletter,
} from '@/components/bluorng/HomeSections';

export const revalidate = 60;

interface HomePageProps {
  searchParams?: Promise<{ preview?: string; token?: string }>;
}

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const isPreview = await isPlayrPreviewRequest(searchParams);
  const cms = await getPlayrCmsPage('home', isPreview);
  if (!cms.metaTitle && !cms.metaDescription) return {};
  return {
    ...(cms.metaTitle ? { title: cms.metaTitle } : {}),
    ...(cms.metaDescription ? { description: cms.metaDescription } : {}),
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const isPreview = await isPlayrPreviewRequest(searchParams);
  const [cms, latest, jerseys, polos, tees, equipment, swimming, bottoms, accessories] = await Promise.all([
    getPlayrCmsPage('home', isPreview),
    getStorefrontCollection('new-in'),
    getStorefrontCollection('all-products'),
  ]);

  const f = cms.fields;
  const heroSlides = f['home.hero.image']
    ? [{ src: f['home.hero.image'], alt: f['home.hero.alt'] || 'playR', href: f['home.hero.href'] || '/collections/all-products' }]
    : undefined;

  return (
    <>
      <Hero cmsSlides={heroSlides} />
      <StoriesBar />
      <ProductSection
        title={f['home.arrivals.heading'] || 'New Arrivals'}
        products={latest.slice(0, 8)}
        moreHref={f['home.arrivals.href'] || '/collections/new-in'}
        gallery
        flat
      />
      <CategoryTiles fields={f} />
      <ProductSection title="Official IPL & Team Jerseys" products={jerseys.slice(0, 8)} moreHref="/collections/jersey" gallery />
      <JerseyBanner fields={f} />
      <CollabMarquee fields={f} />
      <ProductCarousel
        title="Polos & Training Tees"
        products={[...polos, ...tees].slice(0, 8)}
        moreHref="/collections/topwear"
      />
      <BannerSlider />
      <XPProgram />
      <DiscoverCollections />
      <ProductSection title="Pickleball & Training Gear" products={equipment.slice(0, 8)} moreHref="/collections/equipments" gallery />
      <DefyLimits fields={f} />
      <ProductSection title="Swimming" products={swimming.slice(0, 8)} moreHref="/collections/swimming" gallery />
      <ProductSection title="Bottom Wear" products={bottoms.slice(0, 8)} moreHref="/collections/bottomwear" gallery />
      <BrandStory fields={f} />
      <ProductSection title="Caps & Headwear" products={accessories.slice(0, 8)} moreHref="/collections/headwear" gallery />
      <StoresSection />
      <Newsletter />
      <SeoBlock />
      <RecentlyVisited />
    </div>
  );
}
