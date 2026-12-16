'use client';

import Link from 'next/link';
import type { PlayrNavLink, PlayrSiteChrome } from '@/lib/cms/playr-cms';

export default function Footer({
  cmsFooterItems = [],
  cmsBrand,
}: {
  cmsFooterItems?: PlayrNavLink[];
  cmsBrand?: PlayrSiteChrome['brand'];
} = {}) {
  const cmsColumns = cmsFooterItems.filter((item) => Array.isArray(item.children) && item.children.length > 0);
  const cmsFlatLinks = cmsFooterItems.filter((item) => !item.children || item.children.length === 0);

  return (
    <>
      <div className="popstrip">
        <b>Popular searches</b>
        <Link href="/collections/t-shirt">Shop by category</Link>
        <Link href="/collections/new-in">Shop by style</Link>
        <Link href="/collections/all-products">All products</Link>
      </div>

      <footer className="footer">
        <div className="footer__grid">
          {cmsColumns.length > 0 ? (
            cmsColumns.map((col) => (
              <div key={col.label}>
                <h4>{col.label}</h4>
                {(col.children ?? []).map((link) =>
                  link.href.startsWith('http') || link.href.startsWith('tel:') || link.href.startsWith('mailto:') ? (
                    <a
                      key={`${link.href}-${link.label}`}
                      href={link.href}
                      target={link.href.startsWith('http') ? '_blank' : undefined}
                      rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link key={`${link.href}-${link.label}`} href={link.href || '/'}>
                      {link.label}
                    </Link>
                  ),
                )}
              </div>
            ))
          ) : (
            <>
              <div>
                <h4>Connect with us</h4>
                <a href={`tel:${cmsBrand?.supportPhone || '+918448441388'}`}>Call</a>
                <a href="https://wa.me/918448441388">Text (WhatsApp)</a>
                <a href="https://www.instagram.com/playr.in" target="_blank" rel="noreferrer">
                  Instagram
                </a>
                <a href="https://www.playr.in" target="_blank" rel="noreferrer">
                  Website
                </a>
                <a href="https://www.linkedin.com/company/playr" target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              </div>
              <div>
                <h4>Order Support</h4>
                <Link href="/account/returns">Make a return/Exchange</Link>
                <Link href="/pages/returns">Refund/Exchange policy</Link>
                <Link href="/account/tracking">Track your order</Link>
                <Link href="/pages/shipping">Shipping policy</Link>
                <Link href="/pages/faq">FAQ&apos;s</Link>
                <Link href="/pages/terms">Terms</Link>
              </div>
              <div>
                <h4>We are playR</h4>
                <Link href="/about">Our story</Link>
                <Link href="/lookbook">Lookbook</Link>
                <Link href="/account?tab=rewards">Earn Rewards</Link>
                <Link href="/b2b">B2B &amp; Teamwear</Link>
                <Link href="/collections/jersey">Official Jerseys</Link>
                <Link href="/collections/equipments">Equipment</Link>
                <Link href="/collections/all-products">Full Catalog</Link>
                {cmsFlatLinks.map((link) => (
                  <Link key={`${link.href}-${link.label}`} href={link.href || '/'}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </>
          )}
          <div className="footer__bag" aria-hidden>
            <div className="footer__bag-shape">
              <span>
                play<i>R</i>
              </span>
            </div>
          </div>
        </div>
        <p className="footer__bottom">
          {cmsBrand?.copyrightText || `© ${new Date().getFullYear()} playR — All rights reserved`}
        </p>
      </footer>
    </>
  );
}
