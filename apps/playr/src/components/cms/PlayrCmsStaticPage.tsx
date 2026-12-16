import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPlayrCmsPage, isPlayrPreviewRequest, type PlayrCmsBlock } from '@/lib/cms/playr-cms';

export interface PlayrStaticSection {
  title: string;
  content: string[];
}

export function extractPlayrStaticBlocks(blocks: PlayrCmsBlock[]): {
  title: string | null;
  subtitle: string | null;
  sections: Array<{ id: string; heading: string | null; bodyHtml: string | null; bodyText: string | null }>;
} {
  const hero = blocks.find((b) => b.blockType === 'hero');
  const hc = (hero?.content ?? {}) as Record<string, unknown>;
  const title = typeof hc.title === 'string' && hc.title.trim() ? hc.title.trim() : null;
  const subtitle = typeof hc.subtitle === 'string' && hc.subtitle.trim() ? hc.subtitle.trim() : null;

  const sections = blocks
    .filter((b) => b.blockType === 'text_rich' || b.blockType === 'rich_text')
    .map((b, idx) => {
      const c = (b.content ?? {}) as Record<string, unknown>;
      const heading = typeof c.heading === 'string' && c.heading.trim() ? c.heading.trim() : null;
      const bodyHtml = typeof c.body_html === 'string' && c.body_html.trim() ? c.body_html.trim() : null;
      const bodyText = typeof c.body === 'string' && c.body.trim() ? c.body.trim() : null;
      return { id: b.id || `playr-cms-sec-${idx}`, heading, bodyHtml, bodyText };
    })
    .filter((s) => Boolean(s.heading || s.bodyHtml || s.bodyText));

  return { title, subtitle, sections };
}

export async function getPlayrStaticMetadata(slug: string, fallbackTitle: string): Promise<Metadata> {
  const cms = await getPlayrCmsPage(slug, false);
  return {
    title: cms.metaTitle || cms.title || fallbackTitle,
    ...(cms.metaDescription ? { description: cms.metaDescription } : {}),
  };
}

export default async function PlayrCmsStaticPage({
  slug,
  eyebrow,
  defaultTitle,
  defaultSubtitle,
  fallbackSections,
  searchParams,
}: {
  slug: string;
  eyebrow: string;
  defaultTitle: string;
  defaultSubtitle: string;
  fallbackSections: PlayrStaticSection[];
  searchParams?: Promise<{ preview?: string; token?: string }> | { preview?: string; token?: string };
}) {
  const isPreview = await isPlayrPreviewRequest(searchParams);
  const cms = await getPlayrCmsPage(slug, isPreview);
  const parsed = extractPlayrStaticBlocks(cms.blocks);
  const heading = parsed.title || cms.fields['page.title'] || cms.title || defaultTitle;
  const subtitle = parsed.subtitle || cms.fields['page.subtitle'] || defaultSubtitle;

  return (
    <main className="quiet-page min-h-screen bg-background pt-32 pb-24">
      <div className="max-w-[800px] mx-auto px-4 md:px-container-margin-desktop">
        <div className="mb-16">
          <span className="text-primary font-bold text-xs uppercase tracking-[0.3em] mb-4 block">
            {eyebrow}
          </span>
          <h1 className="font-black text-5xl md:text-6xl uppercase tracking-tighter text-on-surface mb-6">
            {heading}
          </h1>
          <p className="text-on-surface-variant text-lg">{subtitle}</p>
        </div>

        <div className="space-y-12">
          {parsed.sections.length > 0
            ? parsed.sections.map((section) => (
                <div key={section.id}>
                  {section.heading ? (
                    <h2 className="font-black text-xl uppercase tracking-tight text-on-surface mb-5 pb-4 border-b border-outline-variant/30">
                      {section.heading}
                    </h2>
                  ) : null}
                  {section.bodyHtml ? (
                    <div
                      className="text-on-surface-variant leading-relaxed space-y-3"
                      dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                    />
                  ) : section.bodyText ? (
                    <p className="text-on-surface-variant leading-relaxed">{section.bodyText}</p>
                  ) : null}
                </div>
              ))
            : fallbackSections.map((section) => (
                <div key={section.title}>
                  <h2 className="font-black text-xl uppercase tracking-tight text-on-surface mb-5 pb-4 border-b border-outline-variant/30">
                    {section.title}
                  </h2>
                  <ul className="space-y-3">
                    {section.content.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-on-surface-variant leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
        </div>

        <div className="mt-16 pt-8 border-t border-outline-variant/30 flex flex-col sm:flex-row gap-4 text-sm text-on-surface-variant">
          <Link href="/pages/privacy" className="hover:text-primary transition-colors font-medium">
            Privacy Policy →
          </Link>
          <Link href="/pages/returns" className="hover:text-primary transition-colors font-medium">
            Returns Policy →
          </Link>
          <Link href="/contact" className="hover:text-primary transition-colors font-medium">
            Contact Us →
          </Link>
        </div>
      </div>
    </main>
  );
}
