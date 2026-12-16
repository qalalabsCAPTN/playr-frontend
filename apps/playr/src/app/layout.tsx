import React from 'react';
import type { Metadata, Viewport } from 'next';
import { Archivo, Chivo, Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/layout/Providers';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { getPlayrCmsPage, getPlayrSiteChrome } from '@/lib/cms/playr-cms';

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', weight: ['400', '500', '600', '700', '800'] });
const chivo = Chivo({ subsets: ['latin'], variable: '--font-chivo' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export async function generateMetadata(): Promise<Metadata> {
  const fields = await loadPlayrContent('home');
  return {
  metadataBase: new URL('https://playr.in'),
  title: {
    default: fields['home.seo.title'] || 'playR | Luxury Sportwear & Performance Gear',
    template: '%s | playR'
  },
  description: fields['home.seo.description'] || 'High-performance athletic gear, official IPL & MLC merchandise, and technical streetwear apparel.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://playr.in',
    title: 'playR | Luxury Sportwear & Performance Gear',
    description: 'High-performance athletic gear, official IPL & MLC merchandise, and technical streetwear apparel.',
    siteName: 'playR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'playR | Luxury Sportwear & Performance Gear',
    description: fields['home.seo.description'] || 'High-performance athletic gear, official IPL & MLC merchandise, and technical streetwear apparel.',
  },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [chrome, homeCms] = await Promise.all([
    getPlayrSiteChrome(false),
    getPlayrCmsPage('home', false),
  ]);

  return (
    <html lang="en">
      <body className={`${archivo.variable} ${chivo.variable} ${inter.variable} min-h-screen flex flex-col`}>
        <Providers>
          <StorefrontShell chrome={chrome} homeFields={homeCms.fields}>
            {children}
          </StorefrontShell>
        </Providers>
      </body>
    </html>
  );
}
