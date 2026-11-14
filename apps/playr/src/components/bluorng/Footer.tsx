'use client';

import Link from 'next/link';
import { usePlayrField } from '@/components/content/PlayrContentProvider';

export default function Footer() {
  const searches = usePlayrField('home.footer.searches', 'Popular searches');
  const connect = usePlayrField('home.footer.connect', 'Connect with us');
  const support = usePlayrField('home.footer.support', 'Order Support');
  const brand = usePlayrField('home.footer.brand', 'We are playR');
  return (
    <>
      <div className="popstrip">
        <b>{searches}</b>
        <Link href="/collections/t-shirt">Shop by category</Link>
        <Link href="/collections/new-in">Shop by style</Link>
        <Link href="/collections/all-products">Shop by color</Link>
      </div>

      <footer className="footer">
        <div className="footer__grid">
          <div>
            <h4>{connect}</h4>
            <a href="tel:+918448441388">Call</a>
            <a href="https://wa.me/918448441388">Text (WhatsApp)</a>
            <a href="https://www.instagram.com/playr.in" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href="https://www.playr.in" target="_blank" rel="noreferrer">
              YouTube
            </a>
            <a href="https://www.linkedin.com" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </div>
          <div>
            <h4>{support}</h4>
            <Link href="/account/returns">Make a return/Exchange</Link>
            <Link href="/pages/returns">Refund/Exchange policy</Link>
            <Link href="/account/tracking">Track your order</Link>
            <Link href="/pages/faq">Shipping policy</Link>
            <Link href="/pages/faq">FAQ&apos;s</Link>
            <Link href="/pages/terms">Terms</Link>
          </div>
          <div>
            <h4>{brand}</h4>
            <Link href="/about">Our story</Link>
            <Link href="/lookbook">Lookbook</Link>
            <Link href="/account?tab=rewards">Earn Rewards</Link>
            <Link href="/b2b">B2B &amp; Teamwear</Link>
            <Link href="/collections/jersey">Official Jerseys</Link>
            <Link href="/collections/equipments">Equipment</Link>
            <Link href="/collections/all-products">Full Catalog</Link>
          </div>
          <div className="footer__bag" aria-hidden>
            <div className="footer__bag-shape">
              <span>
                play<i>R</i>
              </span>
            </div>
          </div>
        </div>
        <p className="footer__bottom">© {new Date().getFullYear()} playR — All rights reserved</p>
      </footer>
    </>
  );
}
