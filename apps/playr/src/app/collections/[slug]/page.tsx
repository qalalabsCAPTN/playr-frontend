import * as React from "react"
import { Suspense } from "react"
import type { Metadata } from "next"
import CollectionView from "@/components/bluorng/CollectionView"
import { collections, formatCollectionTitle } from "@/lib/bluorng-data"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const title = formatCollectionTitle(resolvedParams.slug);
  const col = collections[resolvedParams.slug] || { title, description: `Shop the ${title} collection at playR.` };
  return {
    title: col.title,
    description: `Shop the ${col.title} collection at playR. Luxury sportwear & performance gear.`,
    alternates: {
      canonical: `/collections/${resolvedParams.slug}`,
    }
  }
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const title = formatCollectionTitle(resolvedParams.slug);
  const col = collections[resolvedParams.slug] || { title, description: `Shop the ${title} collection at playR.` };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": col.title,
    "description": col.description,
    "url": `https://playr.in/collections/${resolvedParams.slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense fallback={<div className="listing w-full max-w-[1720px] mx-auto px-6 sm:px-10 py-8 md:py-10" />}>
        <CollectionView handle={resolvedParams.slug} />
      </Suspense>
    </>
  );
}
