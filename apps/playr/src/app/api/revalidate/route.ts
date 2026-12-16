import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const secret = process.env.PLAYR_REVALIDATE_SECRET || process.env.REVALIDATE_SECRET || process.env.CRON_SECRET;
  const provided =
    req.headers.get('x-revalidate-secret') ||
    req.nextUrl.searchParams.get('secret') ||
    (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();

  if (!secret || provided !== secret) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { path?: string; tag?: string };
  const path = typeof body.path === 'string' ? body.path : req.nextUrl.searchParams.get('path');
  const tag = typeof body.tag === 'string' ? body.tag : req.nextUrl.searchParams.get('tag');

  revalidateTag('cms-playr');
  revalidateTag('cms-playr-chrome');
  if (tag) revalidateTag(tag);
  if (path && path.startsWith('/')) {
    revalidatePath(path);
  } else {
    revalidatePath('/', 'layout');
  }

  return NextResponse.json({ ok: true, revalidated: { path: path ?? '/', tag: tag ?? 'cms-playr' } });
}
