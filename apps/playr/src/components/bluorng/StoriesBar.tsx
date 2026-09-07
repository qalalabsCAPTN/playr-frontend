'use client';

import { useState } from 'react';
import Link from 'next/link';
import { lookbookStories } from '@/lib/bluorng-data';

export default function StoriesBar() {
  const [active, setActive] = useState<number | null>(null);
  const stories = lookbookStories;

  return (
    <>
      <div className="stories">
        {stories.map((s, i) => (
          <div key={s.label} className="story-chip" onClick={() => setActive(i)}>
            <div className="story__ring">
              <img src={s.image} alt={s.label} />
            </div>
            <p>{s.label}</p>
          </div>
        ))}
      </div>

      {active !== null && (
        <div className="storyviewer" onClick={() => setActive(null)}>
          <button className="storyviewer__close" aria-label="Close">
            ×
          </button>
          <div className="storyviewer__card" onClick={(e) => e.stopPropagation()}>
            <img src={stories[active].image} alt={stories[active].label} />
            <Link href={stories[active].href} className="storyviewer__cta" onClick={() => setActive(null)}>
              {stories[active].cta}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
