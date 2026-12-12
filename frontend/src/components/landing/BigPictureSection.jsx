import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import { MotionReveal } from '../../motion/MotionPrimitives';
import { VERIFIED_PHOTOS } from '../../data/storyMedia';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Story 1 — The City (Natural Off-White #F4F1EA editorial chapter)
 * Includes a GSAP ScrollTrigger expanding image composition that evolves smoothly
 * as the reader scrolls out of the dark Chennai Hero.
 */
export default function BigPictureSection({
  onSelectTheme,
  reducedMotion = false,
}) {
  const expandWrapRef = useRef(null);

  useEffect(() => {
    const el = expandWrapRef.current;
    if (!el || reducedMotion || typeof ScrollTrigger === 'undefined') return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scale: 0.94, borderRadius: '6px' },
        {
          scale: 1,
          borderRadius: '2px',
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            end: 'top 32%',
            scrub: true,
          },
        }
      );
    }, expandWrapRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="story-city"
      aria-labelledby="story-city-heading"
      className="bg-[#F4F1EA] py-24 text-[#071725] lg:py-32"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-10">
        <MotionReveal className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.14em] text-[#31566B]">
              Story 01 · The City
            </p>
            <h2
              id="story-city-heading"
              className="mt-3 font-display text-3xl font-normal leading-[1.12] tracking-[-0.025em] text-[#071725] sm:text-5xl"
            >
              Every city has a relationship with water.
            </h2>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <p className="text-base leading-relaxed text-[#31566B] sm:text-lg">
              Chennai depends every day on water drawn from underground aquifers, six seasonal reservoirs, northeast monsoon rainfall and low-lying coastal drainage basins.
            </p>
            <button
              type="button"
              onClick={() => onSelectTheme?.('water-challenges')}
              className="inline-flex items-center gap-2 border-b border-[#071725]/35 pb-1 text-sm font-medium text-[#071725] transition-colors hover:border-[#31566B] hover:text-[#31566B]"
            >
              <span>See the four water challenges</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </MotionReveal>

        {/* Scroll-expanding authentic Chennai coastline frame */}
        <div
          ref={expandWrapRef}
          className="mt-14 overflow-hidden bg-[#102A3A] will-change-transform"
        >
          <div className="relative aspect-[16/9] max-h-[560px] w-full overflow-hidden">
            <img
              src={VERIFIED_PHOTOS.shoreline.src}
              alt={VERIFIED_PHOTOS.shoreline.alt}
              loading="lazy"
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#102A3A] px-6 py-4 text-xs text-[#A6AFB5]">
            <span className="text-white">
              Greater Chennai Corporation coastline — 200 wards and 15 administrative zones along the Bay of Bengal.
            </span>
            <span>{VERIFIED_PHOTOS.shoreline.caption}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
