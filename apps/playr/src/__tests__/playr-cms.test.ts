import { describe, expect, it, vi, beforeEach } from 'vitest';
import { getPlayrCmsPage, getPlayrSiteChrome, getPlayrLookbook } from '@/lib/cms/playr-cms';
import { extractPlayrStaticBlocks } from '@/components/cms/PlayrCmsStaticPage';

describe('PlayR CMS BFF client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('parses published Payload CMS page fields and SEO metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            driver: 'payload',
            title: 'Home',
            metaTitle: 'playR | Official Store',
            metaDescription: 'Performance wear',
            fields: { 'home.arrivals.heading': 'Latest Drops' },
            blocks: [],
            draft: false,
          },
        }),
      }),
    );

    const res = await getPlayrCmsPage('home', false);
    expect(res.fromCms).toBe(true);
    expect(res.fields['home.arrivals.heading']).toBe('Latest Drops');
    expect(res.metaTitle).toBe('playR | Official Store');
    expect(res.draft).toBe(false);
  });

  it('falls back safely when CMS endpoint fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const page = await getPlayrCmsPage('home', false);
    const chrome = await getPlayrSiteChrome(false);
    const lb = await getPlayrLookbook('lookbook', false);

    expect(page.fromCms).toBe(false);
    expect(page.fields).toEqual({});
    expect(chrome.fromCms).toBe(false);
    expect(lb).toBeNull();
  });

  it('extracts hero and text_rich blocks for static pages', () => {
    const out = extractPlayrStaticBlocks([
      {
        id: 'h1',
        blockType: 'hero',
        content: { title: 'Terms & Conditions', subtitle: 'Updated rules' },
        blockOrder: 0,
        isVisible: true,
      },
      {
        id: 't1',
        blockType: 'text_rich',
        content: { heading: '1. Rules', body_html: '<p>Follow rules.</p>' },
        blockOrder: 1,
        isVisible: true,
      },
    ]);

    expect(out.title).toBe('Terms & Conditions');
    expect(out.subtitle).toBe('Updated rules');
    expect(out.sections).toHaveLength(1);
    expect(out.sections[0].heading).toBe('1. Rules');
  });
});
