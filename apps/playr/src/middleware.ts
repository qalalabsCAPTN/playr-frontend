import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === '/home') {
    const url = req.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith('/product/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/^\/product\//, '/products/');
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith('/dashboard') && process.env.NODE_ENV === 'production') {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/home', '/product/:path*', '/dashboard/:path*'],
};
