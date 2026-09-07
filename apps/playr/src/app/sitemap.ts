import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://playr.in').replace(/\/$/, '');
  const routes = [
    '',
    '/home',
    '/collections',
    '/cart',
    '/wishlist',
    '/lookbook',
    '/about',
    '/b2b',
    '/challenges',
    '/login',
    '/register',
    '/pages/faq',
    '/pages/privacy',
    '/pages/terms',
    '/pages/returns',
  ];
  return routes.map((path) => ({
    url: `${site}${path || '/'}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: path === '' || path === '/home' ? 1 : 0.7,
  }));
}
