import { cookies } from 'next/headers';

export interface PlayrCmsBlock {
  id: string;
  blockType: string;
  content: Record<string, unknown>;
  blockOrder: number;
  isVisible: boolean;
}

export interface PlayrCmsPageData {
  slug: string;
  title: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  fields: Record<string, string>;
  blocks: PlayrCmsBlock[];
  draft: boolean;
  fromCms: boolean;
}

export interface PlayrNavLink {
  label: string;
  href: string;
  children?: PlayrNavLink[];
}

export interface PlayrSiteChrome {
  headerItems: PlayrNavLink[];
  footerItems: PlayrNavLink[];
  brand: {
    siteName: string | null;
    tagline: string | null;
    supportEmail: string | null;
    supportPhone: string | null;
    copyrightText: string | null;
    socialLinks: Array<{ platform: string; url: string }>;
  } | null;
  fromCms: boolean;
}

export interface PlayrLookbookData {
  title: string;
  description: string | null;
  coverUrl: string | null;
  items: Array<{ id: string; title?: string; imageUrl: string; href?: string }>;
  fromCms: boolean;
}

const DEFAULT_PLAYR_CMS_URL = 'https://ecosystem-admin-1081952187019.asia-south1.run.app';

export function getPlayrCmsBaseUrl(): string {
  return (
    process.env.PLAYR_CMS_BFF_URL ||
    process.env.NEXT_PUBLIC_ECOSYSTEM_ADMIN_URL ||
    DEFAULT_PLAYR_CMS_URL
  ).replace(/\/$/, '');
}

export async function isPlayrPreviewRequest(
  searchParams?: Promise<{ preview?: string; token?: string }> | { preview?: string; token?: string },
): Promise<boolean> {
  if (!searchParams) return false;
  const resolved = await searchParams;
  if (resolved?.preview !== 'true') return false;
  const configured = process.env.PLAYR_CONTENT_PREVIEW_TOKEN;
  if (!configured) return false;
  if (resolved?.token && resolved.token === configured) return true;
  try {
    const jar = await cookies();
    return jar.get('playr_cms_preview')?.value === configured;
  } catch {
    return false;
  }
}

function buildHeaders(isPreview: boolean): HeadersInit {
  const headers: HeadersInit = { Accept: 'application/json' };
  if (isPreview && process.env.PLAYR_CONTENT_PREVIEW_TOKEN) {
    headers['x-playr-preview-token'] = process.env.PLAYR_CONTENT_PREVIEW_TOKEN;
  }
  return headers;
}

export async function getPlayrCmsPage(
  slug: string,
  isPreview = false,
): Promise<PlayrCmsPageData> {
  const empty: PlayrCmsPageData = {
    slug,
    title: null,
    metaTitle: null,
    metaDescription: null,
    fields: {},
    blocks: [],
    draft: false,
    fromCms: false,
  };

  try {
    const url = new URL('/api/public/playr-content', getPlayrCmsBaseUrl());
    url.searchParams.set('resource', 'page');
    url.searchParams.set('slug', slug);

    const res = await fetch(url.toString(), {
      headers: buildHeaders(isPreview),
      next: isPreview
        ? { revalidate: 0 }
        : { revalidate: 60, tags: ['cms-playr', `playr-page-${slug}`] },
    });
    if (!res.ok) return empty;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        driver?: string;
        fallback?: boolean | string;
        title?: string | null;
        metaTitle?: string | null;
        metaDescription?: string | null;
        fields?: Record<string, string>;
        blocks?: PlayrCmsBlock[];
        draft?: boolean;
      };
    };
    if (!json.success || !json.data) return empty;
    return {
      slug,
      title: json.data.title ?? null,
      metaTitle: json.data.metaTitle ?? null,
      metaDescription: json.data.metaDescription ?? null,
      fields: json.data.fields ?? {},
      blocks: Array.isArray(json.data.blocks) ? json.data.blocks.filter((b) => b.isVisible !== false) : [],
      draft: Boolean(json.data.draft),
      fromCms: json.data.driver === 'payload' && !json.data.fallback,
    };
  } catch {
    return empty;
  }
}

export async function getPlayrSiteChrome(isPreview = false): Promise<PlayrSiteChrome> {
  const empty: PlayrSiteChrome = {
    headerItems: [],
    footerItems: [],
    brand: null,
    fromCms: false,
  };

  try {
    const url = new URL('/api/public/playr-content', getPlayrCmsBaseUrl());
    url.searchParams.set('resource', 'chrome');

    const res = await fetch(url.toString(), {
      headers: buildHeaders(isPreview),
      next: isPreview
        ? { revalidate: 0 }
        : { revalidate: 60, tags: ['cms-playr', 'cms-playr-chrome'] },
    });
    if (!res.ok) return empty;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        driver?: string;
        fallback?: boolean;
        chrome?: {
          header?: { items?: PlayrNavLink[] } | null;
          footer?: { items?: PlayrNavLink[] } | null;
          brand?: PlayrSiteChrome['brand'];
        };
      };
    };
    if (!json.success || !json.data || json.data.fallback || !json.data.chrome) return empty;
    return {
      headerItems: json.data.chrome.header?.items ?? [],
      footerItems: json.data.chrome.footer?.items ?? [],
      brand: json.data.chrome.brand ?? null,
      fromCms: json.data.driver === 'payload',
    };
  } catch {
    return empty;
  }
}

export async function getPlayrLookbook(
  slug = 'lookbook',
  isPreview = false,
): Promise<PlayrLookbookData | null> {
  try {
    const url = new URL('/api/public/playr-content', getPlayrCmsBaseUrl());
    url.searchParams.set('resource', 'lookbook');
    url.searchParams.set('slug', slug);

    const res = await fetch(url.toString(), {
      headers: buildHeaders(isPreview),
      next: isPreview
        ? { revalidate: 0 }
        : { revalidate: 60, tags: ['cms-playr', `playr-lookbook-${slug}`] },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: {
        driver?: string;
        lookbook?: {
          title?: string;
          description?: string | null;
          coverUrl?: string | null;
          items?: Array<{ id?: string; title?: string; imageUrl?: string; url?: string; href?: string }>;
        };
      };
    };
    if (!json.success || !json.data?.lookbook) return null;
    const lb = json.data.lookbook;
    return {
      title: lb.title || 'Lookbook',
      description: lb.description ?? null,
      coverUrl: lb.coverUrl ?? null,
      items: (lb.items ?? [])
        .map((it, idx) => ({
          id: String(it.id ?? `lb-${idx}`),
          title: it.title,
          imageUrl: String(it.imageUrl ?? it.url ?? ''),
          href: it.href,
        }))
        .filter((it) => it.imageUrl.length > 0),
      fromCms: json.data.driver === 'payload',
    };
  } catch {
    return null;
  }
}
