'use client';

import React from 'react';
import Link from 'next/link';
import { usePlayrField } from '@/components/content/PlayrContentProvider';

interface JerseyCustomizationSectionProps {
  leftImageSrc?: string;
  rightImageSrc?: string;
  ctaHref?: string;
  ctaText?: string;
}

export default function JerseyCustomizationSection({
  leftImageSrc = 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/1_a7d3a318-96f0-4525-a1b5-0d4974c9baa4.jpg?v=1756796308',
  rightImageSrc = 'https://cdn.shopify.com/s/files/1/0679/5939/0427/files/csk_web_banner__jpg.jpg',
  ctaHref = '/collections/csk',
  ctaText = 'Customise Jersey Now',
}: JerseyCustomizationSectionProps) {
  const badge = usePlayrField('home.customLab.badge', 'Official Match Edition');
  const eyebrow = usePlayrField('home.customLab.eyebrow', 'playR Custom Lab');
  const heading = usePlayrField('home.customLab.heading', 'Customise Your Jersey');
  const description = usePlayrField('home.customLab.description', 'Authentic team jerseys with AERODRY moisture management.');
  const leftAlt = usePlayrField('home.customLab.leftAlt', 'Official CSK Match Jersey Front');
  const rightBadge = usePlayrField('home.customLab.rightBadge', 'Name & Number Printing');
  const rightEyebrow = usePlayrField('home.customLab.rightEyebrow', 'Tournament-Grade Badges');
  const rightHeading = usePlayrField('home.customLab.rightHeading', 'Make It Yours');
  const rightAlt = usePlayrField('home.customLab.rightAlt', 'Official CSK Match Kit Customization');
  const button = usePlayrField('home.customLab.cta', ctaText);
  const href = usePlayrField('home.customLab.href', ctaHref);
  const leftImage = usePlayrField('home.customLab.leftImage', leftImageSrc);
  const rightImage = usePlayrField('home.customLab.rightImage', rightImageSrc);
  return (
    <section className="my-6 mx-3 md:mx-6 select-none">
      {/* 1 Unified Section divided into 2 Image Columns */}
      <div className="relative rounded-2xl overflow-hidden border border-[var(--line)] bg-black shadow-md">
        
        {/* 2 Image Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">
          
          {/* Left Image Column */}
          <div className="relative aspect-[4/3] sm:aspect-[16/10] md:aspect-[4/3] lg:aspect-[16/10] overflow-hidden group">
            <img
              src={leftImage}
              alt={leftAlt}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            {/* Subtle Gradient & Tag */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10 flex flex-col justify-between p-4 md:p-6 text-white">
              <span className="self-start text-[10px] md:text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white border border-white/30">
                {badge}
              </span>
              <div>
                <span className="text-[10px] md:text-xs uppercase font-bold tracking-wider text-amber-300 block">
                  {eyebrow}
                </span>
                <h3 className="text-lg md:text-2xl font-black uppercase tracking-tight text-white mt-0.5">
                  {heading}
                </h3>
                <p className="text-xs text-white/80 mt-1 max-w-sm line-clamp-1">
                  {description}
                </p>
              </div>
            </div>
          </div>

          {/* Right Image Column with the Single Button on the Right Side */}
          <div className="relative aspect-[4/3] sm:aspect-[16/10] md:aspect-[4/3] lg:aspect-[16/10] overflow-hidden group">
            <img
              src={rightImage}
              alt={rightAlt}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            {/* Overlay with Content and Right-Aligned Button */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10 flex flex-col justify-between p-4 md:p-6 text-white">
              <span className="self-start text-[10px] md:text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500 text-black font-extrabold shadow-sm">
                {rightBadge}
              </span>

              <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
                <div>
                  <span className="text-[10px] md:text-xs uppercase font-bold tracking-wider text-white/70 block">
                    {rightEyebrow}
                  </span>
                  <h4 className="text-base md:text-xl font-black uppercase tracking-tight text-white mt-0.5">
                    {rightHeading}
                  </h4>
                </div>

                {/* Single Button on the Right Side */}
                <Link
                  href={href}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs md:text-sm uppercase tracking-wider transition-all duration-200 transform hover:scale-105 shadow-xl shrink-0"
                >
                  {button}
                  <span className="text-base leading-none">→</span>
                </Link>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
