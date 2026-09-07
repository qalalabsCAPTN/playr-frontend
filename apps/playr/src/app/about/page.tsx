import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Our Story' };

const JOURNEY = [
  { year: '2021', title: 'The Inception', text: 'November 2021 marked the launch of playR Apparel, debuting as the Kitting & Clothing Partner for Bihar Cricket Association (BCA).' },
  { year: '2023', title: 'Global Partnerships', text: 'Strategic expansion with Chennai Super Kings (CSK) as Exclusive Global Player Wear Merchandise Partner and entry into the Rajasthan Royals fold.' },
  { year: '2025', title: 'Omni-Channel Future', text: 'Scaling across Quick Commerce, Pickleball Associations, and expanding our footprint to USA, Middle East, and beyond.' },
];

const VALUES = [
  { icon: '🤾', title: 'Player First', text: 'Equip the player with the right tools to excel in their field, prioritizing performance above all else.' },
  { icon: '🎉', title: "Let's Play", text: 'Encourage a healthier, meaningful life through sports, making elite performance accessible to every aspiring athlete.' },
  { icon: '🌐', title: 'Omni-Channel', text: 'Value-driven offerings and accessibility across markets, ensuring playR is where the athlete is.' },
];

const PARTNERS = ['MI', 'CSK', 'RR', 'PBKS', 'KKR', 'GT', 'LSG', 'SRH', 'UP Yoddhas', 'Seattle Orcas'];

export default function AboutPage() {
  return (
    <div className="page">
      <section className="page-hero">
        <span className="page-hero__kicker">Luminous Performance</span>
        <h1>Limitless<br />Performance</h1>
        <p>
          Designed for the elite, engineered for the athlete. We define the intersection of
          technical innovation and modern athletic lifestyle.
        </p>
        <Link href="/collections/all-products" className="pill pill--light">Explore the Core</Link>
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

      <div className="pgrid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="infocard">
          <span>👁</span>
          <h3>Vision</h3>
          <p>
            To inspire and empower individuals to lead healthier, more meaningful lives through
            sports, providing apparel, equipment, and accessories that enrich and enhance everyday
            life.
          </p>
        </div>
        <div className="infocard">
          <span>🚀</span>
          <h3>Mission</h3>
          <p>
            To foster a global community that embraces an active lifestyle while staying true to
            authenticity and innovation. Crafting value and performance-driven products that
            seamlessly integrate comfort and style for the elite player.
          </p>
        </div>
      </div>

      <section className="values">
        <h2>Our Core Values</h2>
        <div className="values__grid">
          {VALUES.map((v) => (
            <div key={v.title} className="infocard" style={{ background: 'var(--chip)' }}>
              <span>{v.icon}</span>
              <h3>{v.title}</h3>
              <p>{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="partners-block">
        <h2>Global Partners — Official Merchandise Suppliers</h2>
        <div className="partners-row">
          {PARTNERS.map((p) => (
            <span key={p} className="partner-chip">{p}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
