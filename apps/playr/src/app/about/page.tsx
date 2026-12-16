import Link from 'next/link';
import type { Metadata } from 'next';
import { getPlayrCmsPage, isPlayrPreviewRequest } from '@/lib/cms/playr-cms';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPlayrCmsPage('about', false);
  return {
    title: cms.metaTitle || cms.title || 'Our Story',
    ...(cms.metaDescription ? { description: cms.metaDescription } : {}),
  };
}

const JOURNEY = [
  { year: '2021', title: 'The Inception', text: 'November 2021 marked the launch of playR Apparel, debuting as the Kitting & Clothing Partner for Bihar Cricket Association (BCA).' },
  { year: '2023', title: 'Global Partnerships', text: 'Strategic expansion with Chennai Super Kings (CSK) as Exclusive Global Player Wear Merchandise Partner and entry into the Rajasthan Royals fold.' },
  { year: '2025', title: 'Omni-Channel Future', text: 'Scaling across Quick Commerce, Pickleball Associations, and expanding our footprint to USA, Middle East, and beyond.' },
];

const VALUES = [
  { title: 'Player first', text: 'Kit that holds up in training and on match day.' },
  { title: "Let's play", text: 'Cricket, training, and pickleball gear you can actually buy.' },
  { title: 'Where you shop', text: 'Team stores, quick commerce, and playr.in.' },
];

const PARTNERS = ['MI', 'CSK', 'RR', 'PBKS', 'KKR', 'GT', 'LSG', 'SRH', 'UP Yoddhas', 'Seattle Orcas'];

export default async function AboutPage({
  searchParams,
}: {
  searchParams?: Promise<{ preview?: string; token?: string }>;
}) {
  const isPreview = await isPlayrPreviewRequest(searchParams);
  const cms = await getPlayrCmsPage('about', isPreview);
  const f = cms.fields;

  return (
    <div className="page">
      <section className="page-hero">
        <span className="page-hero__kicker">{f['about.hero.eyebrow'] || 'Since 2021'}</span>
        <h1>{f['about.hero.heading'] || <>Kit for cricket<br />and training</>}</h1>
        <p>
          {f['about.hero.description'] ||
            'playR clothes players and teams. Clothing partner for Bihar Cricket Association, then merchandise partner for Chennai Super Kings and Rajasthan Royals.'}
        </p>
        <Link href={f['about.hero.href'] || '/collections/all-products'} className="pill pill--light">
          {f['about.hero.cta'] || 'Shop the kit'}
        </Link>
      </section>

      <section className="timeline">
        <h2>Our Journey</h2>
        {JOURNEY.map((j) => (
          <div key={j.year} className="timeline__item">
            <span className="timeline__year">{j.year}</span>
            <div>
              <h4>{j.title}</h4>
              <p>{j.text}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="split-2">
        <div className="infocard">
          <h3>Vision</h3>
          <p>
            Apparel, equipment, and accessories for people who play, on the pitch and in training.
          </p>
        </div>
        <div className="infocard">
          <h3>Mission</h3>
          <p>
            Make that kit comfortable to play in, and stock it where athletes already shop.
          </p>
        </div>
      </div>

      <section className="values">
        <h2>Our Core Values</h2>
        <div className="values__grid">
          {VALUES.map((v) => (
            <div key={v.title} className="infocard" style={{ background: 'var(--chip)' }}>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="partners-block">
        <h2>Teams we kit</h2>
        <div className="partners-row">
          {PARTNERS.map((p) => (
            <span key={p} className="partner-chip">{p}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
