import type { MetadataRoute } from 'next';
import { collections } from '@/lib/bluorng-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://playr.in').replace(/\/$/, '');
  const staticRoutes = [
    '',
    '/collections',
    '/search',
    '/cart',
    '/wishlist',
    '/lookbook',
    '/about',
    '/contact',
    '/b2b',
    '/challenges',
    '/offer',
    '/login',
    '/register',
    '/pages/faq',
    '/pages/privacy',
    '/pages/terms',
    '/pages/returns',
    '/pages/shipping',
  ];
  const collectionRoutes = Object.keys(collections).map((slug) => `/collections/${slug}`);
  return [...staticRoutes, ...collectionRoutes].map((path) => ({
    url: `${site}${path || '/'}`,
    lastModified: new Date(),
    changeFrequency: path.startsWith('/collections/') ? ('daily' as const) : ('weekly' as const),
    priority: path === '' ? 1 : path.startsWith('/collections') ? 0.8 : 0.6,
  }));
}
