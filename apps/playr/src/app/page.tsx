import React from 'react';
import type { Metadata } from 'next';
import Hero from '@/components/bluorng/Hero';
import ProductSection from '@/components/bluorng/ProductSection';
import ProductCarousel from '@/components/bluorng/ProductCarousel';
import BannerSlider from '@/components/bluorng/BannerSlider';
import RecentlyVisited from '@/components/bluorng/RecentlyVisited';
import StoriesBar from '@/components/bluorng/StoriesBar';
import DiscoverCollections from '@/components/bluorng/DiscoverCollections';
import StoresSection from '@/components/bluorng/StoresSection';
import SeoBlock from '@/components/bluorng/SeoBlock';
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
    getStorefrontCollection('jersey'),
    getStorefrontCollection('polos'),
    getStorefrontCollection('t-shirt'),
    getStorefrontCollection('pickleball'),
    getStorefrontCollection('swimming'),
    getStorefrontCollection('bottomwear'),
    getStorefrontCollection('headwear'),
  ]);

  const f = cms.fields;
  const heroSlides = f['home.hero.image']
    ? [{ src: f['home.hero.image'], alt: f['home.hero.alt'] || 'playR', href: f['home.hero.href'] || '/collections/all-products' }]
    : undefined;

  return (
    <>
      <Hero cmsSlides={heroSlides} />
      <ProductSection
        title={f['home.arrivals.heading'] || 'New Arrivals'}
        products={latest.slice(0, 8)}
        moreHref={f['home.arrivals.href'] || '/collections/new-in'}
        gallery
        grid
        flat
      />
      <CategoryTiles fields={f} />
      <ProductCarousel
        title="Trending Now"
        products={[...polos, ...tees].slice(0, 8)}
        moreHref="/collections/topwear"
      />
      <JerseyBanner fields={f} />
      <CollabMarquee fields={f} />
      <ProductSection title="Best Sellers — Official Jerseys" products={jerseys.slice(0, 8)} moreHref="/collections/jersey" gallery />
      <BannerSlider />
      <XPProgram />
      <StoriesBar />
      <DiscoverCollections />
      <ProductSection title="Pickleball & Training Gear" products={equipment.slice(0, 8)} moreHref="/collections/pickleball" gallery />
      <DefyLimits fields={f} />
      <ProductSection title="Swimming" products={swimming.slice(0, 8)} moreHref="/collections/swimming" gallery />
      <ProductSection title="Bottom Wear" products={bottoms.slice(0, 8)} moreHref="/collections/bottomwear" gallery />
      <BrandStory fields={f} />
      <ProductSection title="Caps & Headwear" products={accessories.slice(0, 8)} moreHref="/collections/headwear" gallery />
      <StoresSection />
      <Newsletter />
      <SeoBlock />
      <RecentlyVisited />
    </>
  );
}
