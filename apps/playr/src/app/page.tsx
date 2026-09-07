import React from 'react';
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
import {
  CategoryTiles,
  JerseyBanner,
  CollabMarquee,
  XPProgram,
  DefyLimits,
  BrandStory,
  Newsletter,
} from '@/components/bluorng/HomeSections';

export default async function HomePage() {
  const [latest, jerseys, polos, tees, equipment, swimming, bottoms, accessories] = await Promise.all([
    getStorefrontCollection('new-in'),
    getStorefrontCollection('jersey'),
    getStorefrontCollection('polos'),
    getStorefrontCollection('t-shirt'),
    getStorefrontCollection('equipments'),
    getStorefrontCollection('swimming'),
    getStorefrontCollection('bottomwear'),
    getStorefrontCollection('headwear'),
  ]);

  return (
    <>
      <Hero />
      <StoriesBar />
      <ProductSection title="New Arrivals" products={latest.slice(0, 8)} moreHref="/collections/new-in" gallery flat />
      <CategoryTiles />
      <ProductSection title="Official IPL & Team Jerseys" products={jerseys.slice(0, 8)} moreHref="/collections/jersey" gallery />
      <JerseyBanner />
      <CollabMarquee />
      <ProductCarousel
        title="Polos & Training Tees"
        products={[...polos, ...tees].slice(0, 8)}
        moreHref="/collections/topwear"
      />
      <BannerSlider />
      <XPProgram />
      <DiscoverCollections />
      <ProductSection title="Pickleball & Training Gear" products={equipment.slice(0, 8)} moreHref="/collections/equipments" gallery />
      <DefyLimits />
      <ProductSection title="Swimming" products={swimming.slice(0, 8)} moreHref="/collections/swimming" gallery />
      <ProductSection title="Bottom Wear" products={bottoms.slice(0, 8)} moreHref="/collections/bottomwear" gallery />
      <BrandStory />
      <ProductSection title="Caps & Headwear" products={accessories.slice(0, 8)} moreHref="/collections/headwear" gallery />
      <StoresSection />
      <Newsletter />
      <SeoBlock />
      <RecentlyVisited />
    </>
  );
}
