import Link from 'next/link';
import { getPlayrLookbook, isPlayrPreviewRequest } from '@/lib/cms/playr-cms';

export const revalidate = 60;
export const metadata = { title: 'Lookbook — playR' };

const FRAMES = [
  'artboard-1.jpg',
  'artboard-2.jpg',
  'artboard-3.jpg',
  'artboard-4.jpg',
  'artboard-5.jpg',
  'artboard-6.jpg',
  'artboard-7.jpg',
  'artboard-8.jpg',
  'artboard-9.jpg',
  'artboard-10.jpg',
  'artboard-11.jpg',
  'artboard-12.jpg',
  'artboard-13.jpg',
  'artboard-14.jpg',
  'artboard-15.jpg',
  'artboard-16.jpg',
  'artboard-17.jpg',
  'artboard-18.jpg',
  'artboard-19.jpg',
  'artboard-20.jpg',
  'artboard-21.jpg',
  'Artboard 22.png',
  'Artboard 23.png',
  'Artboard 24.png',
  'Artboard 25.png',
  'Artboard 26.png',
  'Artboard 27.png',
  'Artboard 28.png',
  'Artboard 29.png',
  'Artboard 30.png',
  'Artboard 31.png',
  'Artboard 32.png',
  'Artboard 36.png',
];

export default async function LookbookPage({
  searchParams,
}: {
  searchParams?: Promise<{ preview?: string; token?: string }>;
}) {
  const isPreview = await isPlayrPreviewRequest(searchParams);
  const cmsLookbook = await getPlayrLookbook('lookbook', isPreview);
  const items =
    cmsLookbook && cmsLookbook.items.length > 0
      ? cmsLookbook.items
      : FRAMES.map((file) => ({
          id: file,
          title: `Lookbook ${file}`,
          imageUrl: `/lookbook/${encodeURIComponent(file)}`,
        }));

  return (
    <main className="listing">
      <div className="listing__head">
        <div>
          <h1 className="listing__title">{cmsLookbook?.title || 'Lookbook'}</h1>
          <p className="ui-sub" style={{ marginTop: 8 }}>
            {cmsLookbook?.description ||
              'Campaign frames from the playR lookbook. Open Stories from the header for the full viewer.'}
          </p>
        </div>
        <Link href="/collections/all-products" className="pill">
          Shop the drop
        </Link>
      </div>

      <div
        className="pgrid"
        style={{
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        }}
      >
        {items.map((item) => (
          <figure
            key={item.id}
            style={{
              margin: 0,
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              border: '1px solid var(--line)',
              background: 'var(--chip)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.title || 'playR Lookbook'}
              loading="lazy"
              style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }}
            />
          </figure>
        ))}
      </div>
    </main>
  );
}
